import asyncio
import os
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

if not os.environ.get("DATABASE_URL"):
    os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test.db?timeout=30"

from app.db.database import async_session_factory
from app.models.database import User, UserRole
from app.services.auth import hash_password

async def main():
    async with async_session_factory() as session:
        # Create test user
        user = User(
            email="test@gmail.com",
            username="shlok11",
            password_hash=hash_password("shlok11"),
            full_name="Shlok Tiwari",
            role=UserRole.PRO,
            is_active=True,
            is_verified=True
        )
        session.add(user)
        await session.commit()
        print("Default user 'test@gmail.com' with password 'shlok11' created successfully!")

if __name__ == "__main__":
    asyncio.run(main())
