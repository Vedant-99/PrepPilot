from fastapi import APIRouter, Depends, HTTPException

from coding_problems import TOPICS, PLATFORMS, SHEETS
from database import get_connection
from deps import get_current_user


# Every route in this file starts with /api/coding
router = APIRouter(prefix="/api/coding", tags =["coding"])

# All real problem ids, so we can reject fake ones
VALID_IDS = {p["id"] for t in TOPICS for p in t["problems"]}


# GET -> /api/coding : Problem list, links, and this user's solved ids
@router.get("")
def get_coding(user=Depends(get_current_user)):
    conn = get_connection()
    rows = conn.execute(
        "SELECT problem_id FROM coding_progress WHERE user_id = ?",
        (user["id"],),
    ).fetchall()
    conn.close()

    # Turn the rows into a simple list
    solved_ids = [row["problem_id"] for row in rows]

    return {
        "topics": TOPICS,
        "platforms": PLATFORMS,
        "sheets": SHEETS,
        "solved_ids": solved_ids,
    }

# POST -> mark problem as solved
# INSERT OT IGNORE: if it is already saved, UNIQUE stops a copy and nothing breaks
@router.post("/{problem_id}")
def mark_solved(problem_id: int, user = Depends(get_current_user)):
    if problem_id not in VALID_IDS:
        raise HTTPException(status_code=404, detail ="Problem not found")

    conn = get_connection()
    conn.execute(
        "INSERT OR IGNORE INTO coding_progress (user_id, problem_id) VALUES (?,?)",
        (user["id"],problem_id),
    )
    conn.commit()
    conn.close()
    return {"message": "Marked as solved"}


# DELETE -> remove the tick from problem ans user_id = ? make sure a user can only remove their OWN ticks
@router.delete("/{problem_id}")
def unmark_solved(problem_id: int, user= Depends(get_current_user)):
    conn = get_connection()
    conn.execute(
        "DELETE FROM coding_progress WHERE user_id = ? AND problem_id = ?",
        (user["id"], problem_id),
    )
    conn.commit()
    conn.close()
    return {"message": "Tick removed"}
