import sys
from sqlalchemy import Column, Integer, Text
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from pgvector.sqlalchemy import Vector

Base = declarative_base()

class TestModel(Base):
    __tablename__ = "test_model"
    id = Column(Integer, primary_key=True)
    text = Column(Text)
    embedding = Column(Vector(384), nullable=True)

async def main():
    engine = create_async_engine("sqlite+aiosqlite://")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Created SQLite tables successfully with pgvector Vector column!")
    await engine.dispose()

if __name__ == "__main__":
    import asyncio
    asyncio.run(main())
