from app import app, db, User, Profile

with app.app_context():
    # Usunięcie istniejącego użytkownika, jeśli istnieje
    existing_user = User.query.filter_by(username='testuser').first()
    if existing_user:
        db.session.delete(existing_user)
        db.session.commit()

    # Dodanie nowego użytkownika
    user = User(username='testuser')
    user.set_password('password')
    db.session.add(user)

    # Utworzenie profilu dla użytkownika
    profile = Profile(user=user)
    db.session.add(profile)

    db.session.commit()

print("Test user created.")