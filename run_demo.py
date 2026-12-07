"""Run TimeTable against a separate local SQLite demo database."""

import argparse
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile


PROJECT_DIR = Path(__file__).resolve().parent
DEMO_DATABASE = PROJECT_DIR / "database.demo.db"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=DEMO_DATABASE)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--prepare-only", action="store_true")
    args = parser.parse_args()
    database = args.database.resolve()

    if not database.exists():
        if database != DEMO_DATABASE:
            parser.error("The selected database does not exist. Omit --database to seed a new demo.")
        with tempfile.TemporaryDirectory(prefix=".demo-setup-", dir=PROJECT_DIR) as temp:
            staged_database = Path(temp) / "seed.db"
            env = dict(os.environ, DATABASE_URL=f"sqlite:///{staged_database}")
            subprocess.run([sys.executable, str(PROJECT_DIR / "init_db.py")],
                           cwd=PROJECT_DIR, env=env, check=True)
            try:
                os.link(staged_database, database)
            except FileExistsError:
                pass  # Another runner finished seeding while this one was preparing.

    with sqlite3.connect(database.as_uri() + "?mode=ro", uri=True) as db:
        required = {
            "semesters": {"is_active", "is_published"},
            "users": {"sub_group"},
            "schedule_entries": {"semester_id", "time_slot_id", "sub_group"},
        }
        for table, names in required.items():
            columns = {row[1] for row in db.execute(f"PRAGMA table_info({table})")}
            if not names <= columns:
                parser.error(f"{database.name} has an older schema. Omit --database to use a fresh demo database.")

    print(f"Demo database: {database}", flush=True)
    if args.prepare_only:
        return

    os.environ["DATABASE_URL"] = f"sqlite:///{database}"
    import uvicorn

    print(f"Open http://127.0.0.1:{args.port}/", flush=True)
    uvicorn.run("app:app", host="127.0.0.1", port=args.port)


if __name__ == "__main__":
    main()
