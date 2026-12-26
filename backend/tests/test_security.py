def test_rbac_manager_cannot_access_backups(client, manager_headers):
    # Manager role must be rejected with 403 on Admin routes
    res = client.get("/api/v1/backups", headers=manager_headers)
    assert res.status_code == 403


def test_rbac_manager_cannot_access_audit_logs(client, manager_headers):
    res = client.get("/api/v1/audit-logs", headers=manager_headers)
    assert res.status_code == 403


def test_health_and_readiness_endpoints(client):
    # Liveness check
    liveness = client.get("/api/v1/health")
    assert liveness.status_code == 200
    assert liveness.json()["status"] == "ok"

    # Readiness check
    readiness = client.get("/api/v1/health/ready")
    assert readiness.status_code == 200
    assert readiness.json()["database"] == "connected"


def test_unauthenticated_request_rejected(client):
    res = client.get("/api/v1/employees")
    assert res.status_code == 401
    assert "token is missing" in res.json()["message"].lower()


def test_manager_can_manage_holidays(client, manager_headers):
    # Create holiday as manager
    res = client.post("/api/v1/holidays", json={
        "name": "Manager Added Holiday",
        "date": "2026-11-20",
        "description": "Added by manager test",
        "is_active": True
    }, headers=manager_headers)
    assert res.status_code == 201
    hol_id = res.json()["data"]["id"]

    # Update holiday as manager
    upd = client.put(f"/api/v1/holidays/{hol_id}", json={
        "name": "Manager Renamed Holiday"
    }, headers=manager_headers)
    assert upd.status_code == 200
    assert upd.json()["data"]["name"] == "Manager Renamed Holiday"

    # Delete holiday as manager
    del_res = client.delete(f"/api/v1/holidays/{hol_id}", headers=manager_headers)
    assert del_res.status_code == 200


def test_manager_can_manage_departments(client, manager_headers):
    # Create department as manager
    res = client.post("/api/v1/departments", json={
        "name": "New Manager Dept",
        "description": "Created by manager",
        "is_active": True
    }, headers=manager_headers)
    assert res.status_code == 201
    dept_id = res.json()["data"]["id"]

    # Update department as manager
    upd = client.put(f"/api/v1/departments/{dept_id}", json={
        "description": "Updated description"
    }, headers=manager_headers)
    assert upd.status_code == 200
    assert upd.json()["data"]["description"] == "Updated description"

    # Delete department as manager
    del_res = client.delete(f"/api/v1/departments/{dept_id}", headers=manager_headers)
    assert del_res.status_code == 200


def test_cors_preflight_for_vercel_deployments(client):
    headers = {
        "Origin": "https://attendance-management-system-psi-nine.vercel.app",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization"
    }
    res = client.options("/api/v1/auth/login", headers=headers)
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "https://attendance-management-system-psi-nine.vercel.app"
    assert res.headers.get("access-control-allow-credentials") == "true"


def test_cors_rejects_untrusted_vercel_origin(client):
    headers = {
        "Origin": "https://evil-attacker-site.vercel.app",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization"
    }
    res = client.options("/api/v1/auth/login", headers=headers)
    assert res.status_code == 400
    assert res.headers.get("access-control-allow-origin") is None


def test_cors_preflight_allows_localhost_5173(client):
    headers = {
        "Origin": "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization"
    }
    res = client.options("/api/v1/auth/login", headers=headers)
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert res.headers.get("access-control-allow-credentials") == "true"


def test_cors_origins_validator_handles_quoted_wildcards_and_trailing_slashes():
    from app.core.config import Settings

    # Legacy Render env value wrapped in single quotes with only wildcards -> falls back to explicit defaults
    parsed = Settings.assemble_cors_origins("'[\"*\"]'")
    assert "https://attendance-management-system-psi-nine.vercel.app" in parsed
    assert "http://localhost:5173" in parsed
    assert "*" not in parsed

    # Wildcard subdomain entries dropped; trailing slashes stripped
    parsed2 = Settings.assemble_cors_origins(
        "https://attendance-management-system-psi-nine.vercel.app/, https://*.vercel.app, http://localhost:5173/"
    )
    assert parsed2 == [
        "https://attendance-management-system-psi-nine.vercel.app",
        "http://localhost:5173",
    ]


def test_cors_headers_present_on_post_login_and_401(client):
    origin = "https://attendance-management-system-psi-nine.vercel.app"

    # Invalid login POST returns 401 with ACAO header
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"username_or_email": "nobody", "password": "wrongpassword"},
        headers={"Origin": origin},
    )
    assert bad_login.status_code == 401
    assert bad_login.headers.get("access-control-allow-origin") == origin

    # Protected endpoint without JWT returns 401 with ACAO header
    unauth = client.get("/api/v1/employees", headers={"Origin": origin})
    assert unauth.status_code == 401
    assert unauth.headers.get("access-control-allow-origin") == origin


def test_cors_headers_present_on_valid_login_and_protected_route(client, manager_headers):
    origin = "https://attendance-management-system-psi-nine.vercel.app"
    headers = {**manager_headers, "Origin": origin}
    res = client.get("/api/v1/employees", headers=headers)
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == origin


def test_csv_formula_neutralization():
    from app.services.report_service import ReportService
    assert ReportService._sanitize_csv_cell("=CMD|' /C calc'!A0") == "'=CMD|' /C calc'!A0"
    assert ReportService._sanitize_csv_cell("+1+1") == "'+1+1"
    assert ReportService._sanitize_csv_cell("Normal Name") == "Normal Name"


def test_html_report_escapes_script_tags(client, manager_headers, db_session):
    from app.models.department import Department
    dept = db_session.query(Department).first()
    if not dept:
        dept = Department(name="QA", description="QA team", is_active=True)
        db_session.add(dept)
        db_session.commit()

    # Create an employee with XSS payload in name
    create_res = client.post("/api/v1/employees", json={
        "first_name": "<script>alert(1)</script>",
        "last_name": "Jane",
        "email": "xss-test@example.com",
        "phone": "9999999999",
        "department_id": dept.id,
        "designation": "Tester",
        "joining_date": "2026-01-01",
        "employment_type": "FULL_TIME",
        "status": "ACTIVE"
    }, headers=manager_headers)
    assert create_res.status_code == 201

    res = client.get(
        "/api/v1/reports/export-html?start_date=2026-01-01&end_date=2026-01-02",
        headers=manager_headers
    )
    assert res.status_code == 200
    assert "<script>alert(1)</script>" not in res.text
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in res.text
