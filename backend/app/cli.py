import argparse
import getpass

from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from app.database import SessionLocal, engine
from app.models import Base, User


password_hasher = PasswordHash.recommended()


def create_admin(
    db: Session,
    email: str,
    password: str,
    name: str = "Administrator",
) -> User:
    normalized_email = email.strip().lower()
    if not normalized_email or "@" not in normalized_email:
        raise ValueError("A valid email is required")
    if len(password) < 12:
        raise ValueError("Admin password must be at least 12 characters")

    admin = db.query(User).filter(User.email == normalized_email).one_or_none()
    password_hash = password_hasher.hash(password)
    if admin is None:
        admin = User(
            name=name.strip() or "Administrator",
            email=normalized_email,
            password_hash=password_hash,
            role="admin",
        )
        db.add(admin)
    else:
        admin.role = "admin"
        admin.password_hash = password_hash
    db.commit()
    db.refresh(admin)
    return admin


def main() -> None:
    parser = argparse.ArgumentParser(description="Event booking administration")
    subparsers = parser.add_subparsers(dest="command", required=True)

    create_parser = subparsers.add_parser("create-admin")
    create_parser.add_argument("--email", required=True)
    create_parser.add_argument("--name", default="Administrator")

    args = parser.parse_args()
    if args.command == "create-admin":
        password = getpass.getpass("Admin password: ")
        confirmation = getpass.getpass("Confirm admin password: ")
        if password != confirmation:
            parser.error("Passwords do not match")

        Base.metadata.create_all(bind=engine)
        with SessionLocal() as db:
            create_admin(db, args.email, password, args.name)
        print("Admin account created or promoted.")


if __name__ == "__main__":
    main()
