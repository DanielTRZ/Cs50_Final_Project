from app import app, db, User, SavedJob

with app.app_context():
    user = User.query.filter_by(username='testuser').first()
    if user:
        # Usunięcie istniejących zapisanych ofert, jeśli istnieją
        SavedJob.query.filter_by(user_id=user.id).delete()

        # Dodanie nowej zapisanej oferty
        saved_job = SavedJob(
            title='Test Job',
            company='Test Company',
            location='Test Location',
            link='http://test.com',
            user_id=user.id
        )
        db.session.add(saved_job)
        db.session.commit()
        print("Saved job added for test user.")
    else:
        print("Test user not found.")