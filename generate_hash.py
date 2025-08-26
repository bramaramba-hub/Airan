from passlib.context import CryptContext

# Use the same configuration as in the application
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)

# Generate hash for password "Admin"
password = "Admin"
hashed_password = pwd_context.hash(password)
print(f"\nGenerated hash for password '{password}':")
print(hashed_password)
print("\nYou can use this hash to update the password_hash field in the sys_users table.") 