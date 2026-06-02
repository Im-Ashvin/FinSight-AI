"""
database.py  —  SQLite operations + CSV seed loader
"""

import sqlite3
import pandas as pd
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH  = os.path.join(BASE_DIR, "..", "data", "expenses.db")
CSV_PATH = os.path.join(BASE_DIR, "..", "data", "expense_income_savings_dataset.csv")


def get_db_path():
    return DB_PATH


def _connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    return sqlite3.connect(DB_PATH)


def create_tables():
    conn = _connect()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            Date         TEXT,
            Category     TEXT,
            Amount       REAL,
            Payment_Mode TEXT,
            Location     TEXT,
            Expense_Type TEXT,
            Weekend      TEXT,
            Month        TEXT,
            Year         INTEGER,
            Day          TEXT
        )
    """)
    conn.commit()
    conn.close()


def seed_from_csv():
    """Load CSV into DB only if DB is empty."""
    create_tables()
    conn = _connect()
    count = conn.execute("SELECT COUNT(*) FROM transactions").fetchone()[0]
    if count == 0 and os.path.exists(CSV_PATH):
        df = pd.read_csv(CSV_PATH)
        df = df.rename(columns={"Expense_Type": "Expense_Type"})
        # Ensure correct columns
        for col in ["Date","Category","Amount","Payment_Mode","Location",
                    "Expense_Type","Weekend","Month","Year","Day"]:
            if col not in df.columns:
                df[col] = ""
        df[["Date","Category","Amount","Payment_Mode","Location",
            "Expense_Type","Weekend","Month","Year","Day"]].to_sql(
            "transactions", conn, if_exists="append", index=False
        )
        print(f"[DB] Seeded {len(df)} rows from CSV")
    conn.close()


def get_all_transactions() -> pd.DataFrame:
    seed_from_csv()
    conn = _connect()
    df = pd.read_sql_query(
        "SELECT * FROM transactions ORDER BY Date DESC", conn
    )
    conn.close()
    return df


def insert_transaction(data: dict):
    seed_from_csv()
    conn = _connect()
    conn.execute("""
        INSERT INTO transactions
        (Date, Category, Amount, Payment_Mode, Location,
         Expense_Type, Weekend, Month, Year, Day)
        VALUES (:Date,:Category,:Amount,:Payment_Mode,:Location,
                :Expense_Type,:Weekend,:Month,:Year,:Day)
    """, data)
    conn.commit()
    conn.close()


def delete_transaction(txn_id: int):
    conn = _connect()
    conn.execute("DELETE FROM transactions WHERE id=?", (txn_id,))
    conn.commit()
    conn.close()
