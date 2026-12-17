"""Initialize the local database and seed the labeled demo records if it is empty."""
from backend.database import DEFAULT_DB_PATH, seed_demo_if_empty

if __name__ == "__main__":
    created = seed_demo_if_empty(DEFAULT_DB_PATH)
    print(f"Database ready: {DEFAULT_DB_PATH}")
    print("Inserted the labeled demonstration dataset." if created else "Existing records preserved; no demo rows added.")
