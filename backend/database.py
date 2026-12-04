import sqlite3
from pathlib import Path

#  The database is one file, saved next to this code
DB_PATH = Path(__file__).parent / "preppilot.db"

def get_connection():
    # Open the database-> Rows can be read by column name, like row["email"]
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    # Create the users table if it does not exist yet
    conn = get_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name           TEXT NOT NULL,
            email               TEXT NOT NULL UNIQUE,
            password_hash       TEXT NOT NULL,
            created_at          TEXT DEFAULT CURRENT_TIMESTAMP
        )

    """)

    #  One profile per user. user_id is the primary key, so a user can't have two.
    # skills is a list saved as text, like '["HTML", "AWS"]'
    conn.execute("""
        CREATE TABLE IF NOT EXISTS profiles (
            user_id     INTEGER PRIMARY KEY,
            target_role TEXT NOT NULL,
            study_year  INTEGER NOT NULL,
            skills      TEXT NOT NULL DEFAULT '[]',
            updated_at  TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS questions (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            category    TEXT NOT NULL CHECK (category IN ('technical', 'hr', 'dsa')),
            topic       TEXT NOT NULL,
            difficulty  TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
            question    TEXT NOT NULL UNIQUE,
            key_points  TEXT NOT NULL
        )
    """) 
    # Practice history: one row for each finished round of mock interview
    # category is 'all' when the user did not pick a category (same for difficulty)
    # points_ticked / points_total = key points the user ticked in the self-check
    conn.execute("""
        CREATE TABLE IF NOT EXISTS attempts (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id          INTEGER NOT NULL,
            category         TEXT NOT NULL,
            difficulty       TEXT NOT NULL,
            questions_count  INTEGER NOT NULL,
            points_ticked    INTEGER NOT NULL,
            points_total     INTEGER NOT NULL,
            created_at       TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)
    # Placement tracker: one row for each job or internship application
    # status only accepts the listed words (CHECK)
    # applied_date is text like 2026-11-01 (can be empty if not applied yet)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id       INTEGER NOT NULL,
            company       TEXT NOT NULL,
            role          TEXT NOT NULL,
            status        TEXT NOT NULL DEFAULT 'wishlist'
                          CHECK (status IN ('wishlist','applied','interview','offer','rejected')),
            applied_date  TEXT,
            notes         TEXT NOT NULL DEFAULT '',
            created_at    TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id)  REFERENCES users(id)      
        )
    """)

    # Coding practice: one row for each problem a user ticked as solved
    # problem_id is the id of the problem from our coding_problems.py list
    conn.execute("""
        CREATE TABLE IF NOT EXISTS coding_progress (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id         INTEGER NOT NULL,
        problem_id      INTEGER NOT NULL,
        solved_at       TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (user_id, problem_id),
        FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)
    conn.commit()
    conn.close()



# Runs only when you start this file directly(python database.py)
if __name__  == "__main__":
    init_db()
    print("Database ready")