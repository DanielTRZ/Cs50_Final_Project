import pytest
import json
# Importujemy główną aplikację, obiekt bazy danych i model Usera
# Importing the main application, database object, and User model
from app import app as flask_app, db, User

# ====================================================================
# FIXTURY (Setup i Teardown dla izolacji testów)
# FIXTURES (Setup and Teardown for test isolation)
# ====================================================================

@pytest.fixture
def app():
    # Ustawienie konfiguracji aplikacji dla trybu testowego
    # Setting up the application configuration for testing mode
    flask_app.config.update({
        "TESTING": True,
        # Użycie bazy danych SQLite w pamięci (in-memory) dla pełnej izolacji testów
        # Using an in-memory SQLite database for complete test isolation
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        # Wyłączamy CSRF, aby móc testować formularze bez tokenów zabezpieczających
        # Disabling CSRF to allow form testing without security tokens
        "WTF_CSRF_ENABLED": False
    })
    # Zwracamy skonfigurowaną instancję aplikacji
    # Yielding the configured application instance
    yield flask_app

@pytest.fixture
def client(app):
    # Ustawienie kontekstu aplikacji i klienta testowego
    # Setting up the application context and the test client
    with app.app_context():
        db.create_all() # Tworzymy wszystkie tabele w bazie in-memory / Creating all tables in the in-memory database
        # Zwracamy klienta testowego do wykonywania zapytań HTTP
        # Yielding the test client for performing HTTP requests
        yield app.test_client()
        # Blok 'teardown': sprzątanie po zakończeniu testu
        # Teardown block: cleaning up after the test completes
        db.session.remove()
        db.drop_all() # Usuwamy tabele, aby kolejne testy zaczęły od czystej bazy / Dropping all tables so subsequent tests start with a clean database

# ====================================================================
# TESTY ENDPOINTA WYSZUKIWANIA ('/search')
# SEARCH ENDPOINT TESTS
# ====================================================================

def test_search_endpoint_returns_correct_links(client):
    """
    Sprawdza, czy endpoint wyszukiwania zwraca poprawną strukturę danych.
    Checks if the search endpoint returns the correct data structure.
    """
    # Wykonanie zapytania POST do '/search' z pustym ciałem
    # Performing a POST request to '/search' with an empty body
    response = client.post('/search', json={})
    assert response.status_code == 200 # Oczekiwany kod HTTP 200 / Expected HTTP status code 200
    jobs = response.get_json()
    assert isinstance(jobs, list) # Oczekiwana odpowiedź to lista / Expected response is a list
    assert len(jobs) > 0 # Oczekujemy, że lista nie jest pusta / Expecting the list not to be empty
    for job in jobs:
        assert 'link' in job # Sprawdzamy, czy jest pole 'link' / Checking for the 'link' field
        assert isinstance(job['link'], str)
        assert job['link'].startswith('https://') # Weryfikujemy format linku / Verifying the link format

def test_search_with_query(client):
    """
    Sprawdza, czy wyszukiwanie z konkretnym zapytaniem filtruje wyniki.
    Checks if searching with a specific query filters the results.
    """
    # Wykonanie zapytania POST z frazą wyszukiwania
    # Performing a POST request with a search query
    response = client.post('/search', json={'query': 'frontend developer'})
    assert response.status_code == 200
    jobs = response.get_json()
    assert len(jobs) > 0 # Sprawdzamy, czy filtr zwrócił wyniki / Checking if the filter returned results
    for job in jobs:
        # Weryfikujemy, czy zapytanie jest w tytule
        # Verifying that the query is present in the title (case-insensitive)
        assert 'frontend developer' in job['title'].lower()

# ====================================================================
# TESTY UWIERZYTELNIANIA (Rejestracja/Logowanie/Wylogowanie)
# AUTHENTICATION TESTS (Registration/Login/Logout)
# ====================================================================

def test_user_registration(client):
    """
    Testuje pomyślną rejestrację nowego użytkownika.
    Tests successful registration of a new user.
    """
    response = client.post('/register', data={
        'username': 'testuser',
        'password': 'password',
        'confirm_password': 'password'
    }, follow_redirects=True) # Śledzimy przekierowania / Following redirects

    assert response.status_code == 200
    # Oczekujemy komunikatu sukcesu na stronie docelowej
    # Expecting a success message on the destination page
    assert b'Your account has been created!' in response.data
    # Sprawdzamy bazę danych, czy użytkownik został utworzony
    # Checking the database to see if the user was created
    user = User.query.filter_by(username='testuser').first()
    assert user is not None

def test_user_login_logout(client):
    """
    Testuje pełny cykl logowania i wylogowania użytkownika.
    Tests the complete user login and logout cycle.
    """
    # 1. Przygotowanie: Rejestracja użytkownika testowego / Setup: Registering the test user
    client.post('/register', data={'username': 'testuser', 'password': 'password', 'confirm_password': 'password'})

    # 2. Logowanie / Login
    login_res = client.post('/login', data={'username': 'testuser', 'password': 'password'}, follow_redirects=True)
    assert login_res.status_code == 200
    # Weryfikacja: jest link do wylogowania, nie ma linku do logowania
    # Verification: Logout link is present, Login link is not
    assert b'href="/logout"' in login_res.data
    assert b'href="/login"' not in login_res.data

    # 3. Wylogowanie / Logout
    logout_res = client.get('/logout', follow_redirects=True)
    assert logout_res.status_code == 200
    # Weryfikacja: jest link do logowania, nie ma linku do wylogowania
    # Verification: Login link is present, Logout link is not
    assert b'href="/login"' in logout_res.data
    assert b'href="/logout"' not in logout_res.data

def test_invalid_login(client):
    """
    Testuje nieudane logowanie (błędne hasło).
    Tests failed login (e.g., incorrect password).
    """
    # Przygotowanie: Rejestracja poprawnego użytkownika / Setup: Registering a valid user
    client.post('/register', data={'username': 'testuser', 'password': 'password', 'confirm_password': 'password'})

    # Próba logowania z błędnym hasłem / Attempting to log in with the wrong password
    response = client.post('/login', data={'username': 'testuser', 'password': 'wrongpassword'}, follow_redirects=True)
    assert response.status_code == 200
    # Oczekujemy komunikatu o błędzie / Expecting an error message
    assert b'Login Unsuccessful' in response.data
    # Użytkownik nie jest zalogowany (brak linku 'Logout')
    # User is not logged in (no 'Logout' link)
    assert b'Logout' not in response.data

def test_duplicate_username_registration(client):
    """
    Testuje próbę rejestracji użytkownika o już istniejącej nazwie.
    Tests attempting to register a user with an existing username.
    """
    # 1. Rejestracja pierwszego użytkownika / Registering the first user
    client.post('/register', data={'username': 'testuser', 'password': 'password', 'confirm_password': 'password'})
    
    # 2. Próba rejestracji duplikatu / Attempting to register a duplicate
    response = client.post('/register', data={'username': 'testuser', 'password': 'password2', 'confirm_password': 'password2'})
    assert response.status_code == 200
    # Oczekujemy komunikatu walidacyjnego / Expecting a validation message
    assert b'That username is already taken' in response.data
    # Weryfikujemy, że w bazie pozostał tylko jeden rekord o tej nazwie
    # Verifying that only one record with that username remains in the database
    users = User.query.filter_by(username='testuser').all()
    assert len(users) == 1