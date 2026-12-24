import sqlite3
from contextlib import closing
from typing import List, Optional

from domain.models.container_info import ContainerInfo

DB_PATH = '/docker_sdk_api/assets/aliases.db'


def _connect() -> sqlite3.Connection:
    # one connection per call, a sqlite3 connection can only be used by the thread that opened it
    conn = sqlite3.connect(DB_PATH)
    conn.execute("CREATE TABLE IF NOT EXISTS aliasTable (name, alias, model, dataset, author)")
    conn.execute("CREATE TABLE IF NOT EXISTS tensorboardTable (name, port)")
    return conn


def _fetch_one(query: str, value: str) -> Optional[tuple]:
    with closing(_connect()) as conn:
        return conn.execute(query, (value,)).fetchone()


def add_alias(name: str, alias: str, model: str, dataset: str, author: str) -> None:
    with closing(_connect()) as conn, conn:
        # the row of a previous job with the same name would shadow this one
        conn.execute("DELETE FROM aliasTable WHERE alias=? OR name=?", (alias, name))
        conn.execute("INSERT INTO aliasTable VALUES (?,?,?,?,?)", (name, alias, model, dataset, author))


def get_all_from_name(name: str) -> Optional[ContainerInfo]:
    record = _fetch_one("SELECT alias, model, dataset, author FROM aliasTable WHERE name=?", name)
    if record is None:
        return None
    return ContainerInfo(name=record[0], model=record[1], dataset=record[2], author=record[3])


def get_name_from_alias(alias: str) -> Optional[str]:
    record = _fetch_one("SELECT name FROM aliasTable WHERE alias=?", alias)
    return record[0] if record else None


def get_alias_from_name(name: str) -> Optional[str]:
    record = _fetch_one("SELECT alias FROM aliasTable WHERE name=?", name)
    return record[0] if record else None


def delete_alias(alias: str) -> None:
    with closing(_connect()) as conn, conn:
        conn.execute("DELETE FROM aliasTable WHERE alias=?", (alias,))


def register_tensorboard_mapping(name: str, port: int) -> None:
    with closing(_connect()) as conn, conn:
        conn.execute("DELETE FROM tensorboardTable WHERE name=?", (name,))
        conn.execute("INSERT INTO tensorboardTable VALUES (?,?)", (name, port))


def get_tensorboard_port_from_name(name: str) -> Optional[int]:
    record = _fetch_one("SELECT port FROM tensorboardTable WHERE name=?", name)
    return record[0] if record else None


def get_all_ports() -> List[str]:
    with closing(_connect()) as conn:
        return [str(port) for port, in conn.execute("SELECT port FROM tensorboardTable")]


def delete_tensorboard_mapping(name: str) -> None:
    with closing(_connect()) as conn, conn:
        conn.execute("DELETE FROM tensorboardTable WHERE name=?", (name,))
