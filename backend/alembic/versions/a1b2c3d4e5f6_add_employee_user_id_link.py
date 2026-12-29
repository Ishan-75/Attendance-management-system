"""add_employee_user_id_link

Revision ID: a1b2c3d4e5f6
Revises: 17edbd62b834
Create Date: 2026-12-29 23:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "17edbd62b834"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing_cols = {c["name"] for c in insp.get_columns("employees")}

    if "user_id" not in existing_cols:
        with op.batch_alter_table("employees", schema=None) as batch_op:
            batch_op.add_column(sa.Column("user_id", sa.Integer(), nullable=True))
            batch_op.create_foreign_key(
                "fk_employees_user_id_users",
                "users",
                ["user_id"],
                ["id"],
                ondelete="SET NULL",
            )
            batch_op.create_index("ix_employees_user_id", ["user_id"], unique=True)
    else:
        existing_indexes = {i["name"] for i in insp.get_indexes("employees")}
        if "ix_employees_user_id" not in existing_indexes:
            op.create_index("ix_employees_user_id", "employees", ["user_id"], unique=True)


def downgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    existing_cols = {c["name"] for c in insp.get_columns("employees")}

    if "user_id" in existing_cols:
        with op.batch_alter_table("employees", schema=None) as batch_op:
            batch_op.drop_index("ix_employees_user_id")
            batch_op.drop_constraint("fk_employees_user_id_users", type_="foreignkey")
            batch_op.drop_column("user_id")
