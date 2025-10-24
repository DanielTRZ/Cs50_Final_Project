document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("filters-form");
    const jobList = document.getElementById("job-list");
    const spinner = document.getElementById("spinner");

    // Quiz elements
    const quizContainer = document.getElementById('quiz-container');
    const quizStartScreen = document.getElementById('quiz-start-screen');
    const quizMainScreen = document.getElementById('quiz-main-screen');
    const quizSummaryScreen = document.getElementById('quiz-summary-screen');
    const startQuizBtn = document.getElementById('start-quiz-btn');
    const quizForm = document.getElementById("quiz-form");
    const questionCounterEl = document.getElementById('question-counter');
    const prevQuestionBtn = document.getElementById('prev-question-btn');
    const nextQuestionBtn = document.getElementById('next-question-btn');
    const quizNavigation = document.getElementById('quiz-navigation');
    const finishQuizBtn = document.getElementById('finish-quiz-btn');
    const repeatQuizBtn = document.getElementById('repeat-quiz-btn');
    const showAnswersBtn = document.getElementById('show-answers-btn');
    const quizScoreTextEl = document.getElementById('quiz-score-text');
    const scoreHeartsEl = document.getElementById('score-hearts');

    // Modal elements
    const modal = document.getElementById("custom-modal");
    const modalMessage = document.getElementById("modal-message");
    const closeModalBtn = document.querySelector(".modal-close-btn");

    // Back to Top Button
    const backToTopBtn = document.getElementById("back-to-top-btn");

    // Show More Button
    const showMoreBtn = document.getElementById('show-more-btn');
    const jobListContainer = document.getElementById('job-list-container');

    let currentLang = localStorage.getItem("lang") || "pl";
    let translations = {};
    let quizQuestions = [];
    let currentQuestionIndex = 0;
    let userAnswers = [];

    // =======================
    // Modal Logic
    // =======================
    function showModal(message) {
        modalMessage.textContent = message;
        modal.style.display = "flex";
        setTimeout(() => modal.classList.add('show'), 10);
    }

    function hideModal() {
        modal.classList.remove('show');
        setTimeout(() => modal.style.display = "none", 300);
    }

    function showConfirmationModal(message) {
        return new Promise((resolve) => {
            const confirmationModal = document.getElementById("confirmation-modal");
            const confirmMessage = document.getElementById("confirmation-message");
            const confirmYesBtn = document.getElementById("confirm-yes");
            const confirmNoBtn = document.getElementById("confirm-no");

            confirmMessage.textContent = message;

            // Update button text based on current language
            confirmYesBtn.textContent = translations.yesButton || "Tak";
            confirmNoBtn.textContent = translations.noButton || "Nie";

            confirmationModal.style.display = "flex";
            setTimeout(() => confirmationModal.classList.add('show'), 10);

            confirmYesBtn.onclick = () => {
                confirmationModal.classList.remove('show');
                setTimeout(() => confirmationModal.style.display = "none", 300);
                resolve(true);
            };

            confirmNoBtn.onclick = () => {
                confirmationModal.classList.remove('show');
                setTimeout(() => confirmationModal.style.display = "none", 300);
                resolve(false);
            };
        });
    }

    const cvInput = document.querySelector('input[type="file"][name="cv"]');
    const fileChosenSpan = document.getElementById('file-chosen');

    if (cvInput && fileChosenSpan) {
        cvInput.addEventListener('change', function() {
            if (this.files.length > 0) {
                fileChosenSpan.textContent = this.files[0].name;
                fileChosenSpan.removeAttribute('data-i18n'); // Usuwamy, by nie nadpisać nazwy pliku
            } else {
                fileChosenSpan.textContent = translations.noFileChosen || 'Nie wybrano pliku';
                fileChosenSpan.setAttribute('data-i18n', 'noFileChosen');
            }
        });
    }

    if(modal) {
        closeModalBtn.addEventListener("click", hideModal);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) {
                hideModal();
            }
        });
    }

    // =======================
    // 0. Tryb wysokiego kontrastu
    // =======================
    const accessibilityToggle = document.getElementById("accessibility-toggle");

    if (accessibilityToggle) {
        accessibilityToggle.addEventListener("click", () => {
            document.body.classList.toggle("high-contrast");
            if (document.body.classList.contains("high-contrast")) {
                localStorage.setItem("highContrast", "true");
            } else {
                localStorage.removeItem("highContrast");
            }
        });

        if (localStorage.getItem("highContrast") === "true") {
            document.body.classList.add("high-contrast");
        }
    }

    // =======================
    // 1. Pobieranie ofert
    // =======================
    async function fetchJobs() {
        if (!jobList) return;
        spinner.style.display = "block";
        jobList.innerHTML = "";

        const data = {
            query: document.getElementById("query-input").value,
            location: document.getElementById("location-input").value,
            job_type: document.getElementById("job-type-select").value,
            experience_level: document.getElementById("experience-select").value,
            inclusion: document.getElementById("inclusion-select").value
        };

        try {
            const res = await fetch("/search", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(data)
            });

            const jobs = await res.json();
            spinner.style.display = "none";

            if (!jobs || jobs.length === 0) {
                jobList.innerHTML = `<p class="no-results"><i class="fas fa-info-circle"></i> ${translations.noJobsFound || "Brak wyników"}</p>`;
                if(showMoreBtn) showMoreBtn.style.display = 'none';
            } else {
                jobs.forEach(job => {
                    const card = document.createElement("div");
                    card.className = "job-card";
                    card.innerHTML = `
                        <div class="company-info">
                            <h3>${job.company}</h3>
                            <span class="job-type-badge">${job.type}</span>
                        </div>
                        <h4>${job.title}</h4>
                        <p><i class="fas fa-map-marker-alt"></i> ${job.location}</p>
                        <p><i class="fas fa-user-tie"></i> ${job.experience}</p>
                        <div class="description">${job.description}</div>
                        <div class="inclusion-tags">
                            ${(job.inclusion_tags || []).map(tag => `<span class="inclusion-tag">${tag}</span>`).join("")}
                        </div>
                        <a href="${job.link}" target="_blank" class="view-offer-button"><i class="fas fa-eye"></i> ${translations.viewOfferButton || "Zobacz ofertę"}</a>
                        <button class="save-job-button" data-job-link="${job.link}" data-job-title="${job.title}" data-job-company="${job.company}" data-job-location="${job.location}"><i class="fas fa-heart"></i> ${translations.saveOfferButton || "Zapisz"}</button>
                        <button class="apply-button" data-job-link="${job.link}" data-job-title="${job.title}" data-job-company="${job.company}"><i class="fas fa-paper-plane"></i> ${translations.applyButton || "Aplikuj"}</button>
                    `;
                    jobList.appendChild(card);
                });

                if (showMoreBtn) {
                    if (jobs.length > 6) {
                        showMoreBtn.style.display = 'block';
                    } else {
                        showMoreBtn.style.display = 'none';
                    }
                }
            }
        } catch (err) {
            spinner.style.display = "none";
            jobList.innerHTML = `<p class="no-results"><i class="fas fa-exclamation-circle"></i> ${translations.errorGeneric || "Wystąpił błąd"}</p>`;
            console.error(err);
        }
    }

    if (form) form.addEventListener("input", fetchJobs);

    if (jobList) {
        jobList.addEventListener('click', async (e) => {
            const saveButton = e.target.closest('.save-job-button');
            const applyButton = e.target.closest('.apply-button');

            if (saveButton) {
                e.preventDefault();
                const jobData = {
                    link: saveButton.dataset.jobLink,
                    title: saveButton.dataset.jobTitle,
                    company: saveButton.dataset.jobCompany,
                    location: saveButton.dataset.jobLocation,
                };

                const res = await fetch('/save-job', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(jobData),
                });

                if (res.status === 401) {
                    showModal(translations.loginRequired || "You need to be logged in to save a job.");
                    return;
                }

                const result = await res.json();
                const messageKey = result.message || result.error;
                showModal(translations[messageKey] || messageKey);
            }

            if (applyButton) {
                e.preventDefault();
                const jobData = {
                    link: applyButton.dataset.jobLink,
                    title: applyButton.dataset.jobTitle,
                    company: applyButton.dataset.jobCompany,
                };

                const res = await fetch('/apply-job', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(jobData),
                });

                if (res.status === 401) {
                    showModal(translations.loginRequiredApply || "You need to be logged in to apply.");
                    return;
                }

                const result = await res.json();
                const messageKey = result.message || result.error;
                showModal(translations[messageKey] || messageKey);
            }
        });
    }

    if (showMoreBtn) {
        showMoreBtn.addEventListener('click', () => {
            const isExpanded = jobList.classList.toggle('expanded');
            if (isExpanded) {
                showMoreBtn.innerHTML = `${translations.showLess || 'Ukryj'} ↑`;
            } else {
                showMoreBtn.innerHTML = `${translations.showMore || 'Pokaż więcej'} ↓`;
                jobListContainer.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    // =======================
    // 2. Powiększanie/Zmniejszanie czcionki
    // =======================
    let currentFontSize = parseInt(localStorage.getItem("fontSize")) || 16;
    document.body.style.fontSize = currentFontSize + "px";

    const fontIncrease = document.getElementById("font-increase");
    const fontDecrease = document.getElementById("font-decrease");

    if (fontIncrease) fontIncrease.addEventListener("click", () => {
        currentFontSize += 2;
        document.body.style.fontSize = currentFontSize + "px";
        localStorage.setItem("fontSize", currentFontSize);
    });

    if (fontDecrease) fontDecrease.addEventListener("click", () => {
        if (currentFontSize > 10) {
            currentFontSize -= 2;
            document.body.style.fontSize = currentFontSize + "px";
            localStorage.setItem("fontSize", currentFontSize);
        }
    });

    // =======================
    // 3. Tłumaczenia (PL/EN)
    // =======================
    function applyTranslations(scope = document) {
        scope.querySelectorAll("[data-i18n]").forEach(el => {
            const key = el.getAttribute("data-i18n");
            if (translations[key]) el.textContent = translations[key];
        });
        scope.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
            const key = el.getAttribute("data-i18n-placeholder");
            if (translations[key]) el.setAttribute("placeholder", translations[key]);
        });
        scope.querySelectorAll("[data-i18n-title]").forEach(el => {
            const key = el.getAttribute("data-i18n-title");
            if (translations[key]) el.setAttribute("title", translations[key]);
        });
        scope.querySelectorAll("[data-i18n-value]").forEach(el => {
            const key = el.getAttribute("data-i18n-value");
            if (translations[key]) el.setAttribute("value", translations[key]);
        });
    }

    async function loadTranslations(lang) {
        try {
            const res = await fetch(`/static/translations/${lang}.json`);
            translations = await res.json();

            quizQuestions = translations.quizQuestions || [];

            applyTranslations(); // Zastosuj tłumaczenia globalnie

            localStorage.setItem("lang", lang);
        } catch (err) {
            console.error("Błąd ładowania tłumaczeń:", err);
        }
    }

    const langPL = document.getElementById("lang-pl");
    const langEN = document.getElementById("lang-en");

    if (langPL) langPL.addEventListener("click", async () => {
        currentLang = "pl";
        await loadTranslations("pl");
    });
    if (langEN) langEN.addEventListener("click", async () => {
        currentLang = "en";
        await loadTranslations("en");
    });

    // =======================
    // 4. Quiz inkluzywności
    // =======================
    function renderCurrentQuestion() {
        if (!quizQuestions || quizQuestions.length === 0 || !quizForm) return;

        quizForm.innerHTML = "";
        const q = quizQuestions[currentQuestionIndex];
        const idx = currentQuestionIndex;

        const qDiv = document.createElement("div");
        qDiv.className = "quiz-question";
        qDiv.innerHTML = `<p>${idx + 1}. ${q.question}</p>`;

        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'quiz-options';

        Object.entries(q.options).forEach(([key, val]) => {
            const optionBtn = document.createElement('button');
            optionBtn.type = 'button';
            optionBtn.className = 'quiz-option-btn';
            optionBtn.dataset.value = key;
            optionBtn.textContent = val;
            if (userAnswers[idx] === key) {
                optionBtn.classList.add('selected');
            }
            optionsContainer.appendChild(optionBtn);
        });
        qDiv.appendChild(optionsContainer);

        quizForm.appendChild(qDiv);

        questionCounterEl.textContent = (translations.questionCounter || "Question {current} of {total}")
            .replace('{current}', idx + 1)
            .replace('{total}', quizQuestions.length);

        prevQuestionBtn.disabled = idx === 0;
        nextQuestionBtn.disabled = userAnswers[idx] === null;
        nextQuestionBtn.textContent = (idx === quizQuestions.length - 1)
            ? (translations.finishQuiz || "Finish Quiz")
            : (translations.nextQuestion || "Next Question");
    }

    function renderScoreHearts(score, total) {
        if (!scoreHeartsEl) return;
        scoreHeartsEl.innerHTML = '';
        for (let i = 0; i < total; i++) {
            const heart = document.createElement('span');
            heart.className = 'heart';
            heart.textContent = '♥';
            if (i < score) {
                heart.classList.add('correct');
            } else {
                heart.classList.add('incorrect');
            }
            scoreHeartsEl.appendChild(heart);
        }
    }

    function showSummary() {
        let score = 0;
        userAnswers.forEach((answer, index) => {
            if (answer === quizQuestions[index].correct_answer) {
                score++;
            }
        });

        renderScoreHearts(score, quizQuestions.length);
        quizScoreTextEl.textContent = (translations.quizYourScore || "Your score: {score}/{total}")
            .replace('{score}', score)
            .replace('{total}', quizQuestions.length);

        quizMainScreen.style.display = 'none';
        quizSummaryScreen.style.display = 'block';
    }

    function resetQuiz() {
        quizSummaryScreen.style.display = 'none';
        quizMainScreen.style.display = 'none';
        quizStartScreen.style.display = 'block';
    }

    function startQuiz() {
        currentQuestionIndex = 0;
        userAnswers = new Array(quizQuestions.length).fill(null);
        quizStartScreen.style.display = 'none';
        quizSummaryScreen.style.display = 'none';
        quizMainScreen.style.display = 'block';
        renderCurrentQuestion();
    }

    if (startQuizBtn) startQuizBtn.addEventListener('click', startQuiz);
    if (repeatQuizBtn) repeatQuizBtn.addEventListener('click', startQuiz);
    if (finishQuizBtn) {
        finishQuizBtn.addEventListener('click', () => {
            showSummary();
        });
    }

    if (quizForm) {
        quizForm.addEventListener('click', (e) => {
            const target = e.target;
            if (target.classList.contains('quiz-option-btn')) {
                const parentOptions = target.closest('.quiz-options');
                parentOptions.querySelectorAll('.quiz-option-btn').forEach(btn => {
                    btn.classList.remove('selected');
                });
                target.classList.add('selected');
                userAnswers[currentQuestionIndex] = target.dataset.value;
                nextQuestionBtn.disabled = false;
            }
        });
    }

    if (quizNavigation) {
        prevQuestionBtn.addEventListener('click', () => {
            if (currentQuestionIndex > 0) {
                currentQuestionIndex--;
                renderCurrentQuestion();
            }
        });

        nextQuestionBtn.addEventListener('click', () => {
            if (currentQuestionIndex < quizQuestions.length - 1) {
                currentQuestionIndex++;
                renderCurrentQuestion();
            } else {
                showSummary();
            }
        });
    }

    if (showAnswersBtn) {
        showAnswersBtn.addEventListener('click', () => {
            alert("Functionality to show answers will be implemented here.");
        });
    }

    // =======================
    // Back to Top Button Logic
    // =======================
    if (backToTopBtn) {
        window.onscroll = function() {
            if (document.body.scrollTop > 200 || document.documentElement.scrollTop > 200) {
                backToTopBtn.style.display = "block";
            } else {
                backToTopBtn.style.display = "none";
            }
        };

        backToTopBtn.addEventListener("click", function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // =======================
    // 5. Saved Jobs Page Logic
    // =======================
    const savedJobsList = document.getElementById("saved-jobs-list");
    if (savedJobsList) {
        savedJobsList.addEventListener('click', async (e) => {
            const deleteButton = e.target.closest('.delete-saved-job-btn');
            if (deleteButton) {
                e.preventDefault();

                if (confirm(translations.deleteJobConfirmation)) {
                    const jobCard = deleteButton.closest('.job-card');
                    const jobId = jobCard.dataset.jobId;

                    try {
                        const res = await fetch(`/delete-saved-job/${jobId}`, { method: 'POST' });
                        const result = await res.json();

                        if (res.ok) {
                            jobCard.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
                            jobCard.style.opacity = '0';
                            jobCard.style.transform = 'scale(0.9)';
                            setTimeout(() => {
                                jobCard.remove();
                                // Check if there are any jobs left
                                if (savedJobsList.children.length === 0) {
                                    savedJobsList.innerHTML = `<p data-i18n="noSavedOffers">${translations.noSavedOffers}</p>`;
                                }
                            }, 500);
                            showModal(translations.jobDeleted);
                        } else {
                            showModal(result.error || translations.errorGeneric);
                        }
                    } catch (err) {
                        showModal(translations.errorGeneric);
                        console.error('Error deleting job:', err);
                    }
                }
            }
        });
    }

    const myCvSection = document.querySelector('.content-section');
    if (myCvSection) {
        myCvSection.addEventListener('click', async (e) => {
            const deleteButton = e.target.closest('.delete-cv-btn');
            if (deleteButton) {
                e.preventDefault();
                const confirmed = await showConfirmationModal(translations.deleteCvConfirmation);
                if (confirmed) {
                    try {
                        const res = await fetch('/delete-cv', {
                            method: 'POST',
                            headers: { 'X-Requested-With': 'XMLHttpRequest' }
                        });
                        const result = await res.json();

                        if (res.ok) {
                            showModal(translations[result.message] || result.message);
                            const cvInfo = document.getElementById('cv-info');
                            cvInfo.innerHTML = `<p data-i18n="noCvUploaded">${translations.noCvUploaded}</p>`;
                            document.getElementById('upload-cv-legend').textContent = translations.uploadNewCv;
                        } else {
                            showModal(translations[result.error] || translations.errorGeneric);
                        }
                    } catch (err) {
                        showModal(translations.errorGeneric);
                        console.error('Błąd podczas usuwania CV:', err);
                    }
                }
            }
        });
    }

    // =======================
    // 6. My CV Page Logic
    // =======================

    const cvForm = document.getElementById('cv-upload-form');
    if (cvForm) {
        cvForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(cvForm);
            const cvFile = formData.get('cv');

            if (!cvFile || cvFile.size === 0) {
                showModal(translations.noFileSelected);
                return;
            }

            try {
                const res = await fetch(cvForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                if (res.ok) {
                    const result = await res.json();
                    showModal(translations[result.message] || result.message);

                    // Update UI
                    const cvInfo = document.getElementById('cv-info');
                    cvInfo.innerHTML = `
                        <div class="d-flex justify-content-between align-items-center">
                            <p><strong data-i18n="currentCv"></strong> ${result.filename}</p>
                            <div>
                                <a href="/uploads/${result.filename}" target="_blank" class="btn btn-info btn-sm" data-i18n="viewButton"></a>
                                <button class="btn btn-danger btn-sm delete-cv-btn" data-i18n="delete"></button>
                            </div>
                        </div>
                    `;

                    // Re-apply translations to the new elements
                    cvInfo.querySelector('[data-i18n="currentCv"]').textContent = translations.currentCv;
                    cvInfo.querySelector('[data-i18n="viewButton"]').textContent = translations.viewButton;
                    cvInfo.querySelector('[data-i18n="delete"]').textContent = translations.delete;


                    document.getElementById('upload-cv-legend').textContent = translations.uploadAnotherCv;
                    cvForm.reset();
                } else {
                    const error = await res.json();
                    showModal(translations[error.error] || translations.errorGeneric);
                }
            } catch (err) {
                showModal(translations.errorGeneric);
                console.error('Error uploading CV:', err);
            }
        });
    }

    // =======================
    // 7. About Me Page Logic
    // =======================
    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
        const fieldset = document.getElementById('profile-fieldset');
        const editBtn = document.getElementById('edit-profile-btn');
        const saveBtn = document.getElementById('save-profile-btn');
        const cancelBtn = document.getElementById('cancel-edit-btn');
        const addExperienceBtn = document.getElementById('add-experience-btn');
        const addCourseBtn = document.getElementById('add-course-btn');
        const originalValues = {};

        const toggleEditMode = (isEdit) => {
            fieldset.disabled = !isEdit;
            saveBtn.style.display = isEdit ? 'inline-flex' : 'none';
            cancelBtn.style.display = isEdit ? 'inline-flex' : 'none';
            editBtn.style.display = isEdit ? 'none' : 'inline-flex';
            addExperienceBtn.style.display = isEdit ? 'inline-block' : 'none';
            addCourseBtn.style.display = isEdit ? 'inline-block' : 'none';

            const descriptionTextareas = fieldset.querySelectorAll('.experience-description');
            descriptionTextareas.forEach(textarea => {
                textarea.readOnly = !isEdit;
            });
        };

        editBtn.addEventListener('click', () => {
            // Save original values
            const inputs = fieldset.querySelectorAll('input, textarea');
            inputs.forEach(input => {
                originalValues[input.name] = input.value;
            });
            toggleEditMode(true);
        });

        cancelBtn.addEventListener('click', () => {
            // Restore original values
            const inputs = fieldset.querySelectorAll('input, textarea');
            inputs.forEach(input => {
                input.value = originalValues[input.name];
            });
            toggleEditMode(false);
        });

        saveBtn.addEventListener('click', async () => {
            // Usunięcie starych komunikatów o błędach
            document.querySelectorAll('.error-message').forEach(el => el.remove());

            const payload = {
                first_name: document.querySelector('[name="first_name"]').value,
                last_name: document.querySelector('[name="last_name"]').value,
                date_of_birth: document.querySelector('[name="date_of_birth"]').value,
                schools: document.querySelector('[name="schools"]').value,
                experiences: [],
                courses: []
            };

            document.querySelectorAll('.experience-entry').forEach(entry => {
                payload.experiences.push({
                    job_title: entry.querySelector('[name^="experience_job_title"]').value,
                    company: entry.querySelector('[name^="experience_company"]').value,
                    start_date: entry.querySelector('[name^="experience_start_date"]').value,
                    end_date: entry.querySelector('[name^="experience_end_date"]').value,
                    description: entry.querySelector('[name^="experience_description"]').value
                });
            });

            document.querySelectorAll('.course-entry').forEach(entry => {
                payload.courses.push({
                    name: entry.querySelector('[name^="course_name"]').value,
                    organizer: entry.querySelector('[name^="course_organizer"]').value,
                    end_date: entry.querySelector('[name^="course_end_date"]').value
                });
            });

            try {
                const res = await fetch(profileForm.action, {
                    method: 'POST',
                    body: JSON.stringify(payload),
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });
                const result = await res.json();
                if (res.ok) {
                    showModal(result.message || translations.profileUpdatedSuccess);
                    toggleEditMode(false);
                } else if (res.status === 400 && result.errors) {
                    // Wyświetlenie błędów walidacji
                    for (const [field, message] of Object.entries(result.errors)) {
                        const input = document.querySelector(`[name="${field}"]`) || document.querySelector(`[name^="${field.split('_')[0]}"]`);
                        if (input) {
                            const errorEl = document.createElement('div');
                            errorEl.className = 'error-message';
                            errorEl.style.color = 'red';
                            errorEl.textContent = message;
                            input.parentElement.appendChild(errorEl);
                        }
                    }
                } else {
                    showModal(result.error || translations.errorGeneric);
                }
            } catch (err) {
                showModal(translations.errorGeneric);
                console.error('Błąd podczas zapisywania profilu:', err);
            }
        });

        // Logika dynamicznego dodawania/usuwania
        const experienceSection = document.getElementById('experience-section');
        const coursesSection = document.getElementById('courses-section');
        const experienceTemplate = document.getElementById('experience-template');
        const courseTemplate = document.getElementById('course-template');

        addExperienceBtn.addEventListener('click', () => {
            const clone = experienceTemplate.content.cloneNode(true);
            const newEntry = clone.querySelector('.experience-entry');

            const newTextarea = clone.querySelector('.experience-description');
            if (newTextarea) {
                newTextarea.readOnly = false;
            }

            experienceSection.appendChild(clone);

            // Zastosuj tłumaczenia tylko do nowego elementu
            if (newEntry) {
                applyTranslations(newEntry);
            }
        });

        addCourseBtn.addEventListener('click', () => {
            const clone = courseTemplate.content.cloneNode(true);
            const newEntry = clone.querySelector('.course-entry');

            coursesSection.appendChild(clone);

            // Zastosuj tłumaczenia tylko do nowego elementu
            if (newEntry) {
                applyTranslations(newEntry);
            }
        });

        profileForm.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-entry-btn')) {
                e.target.closest('.experience-entry, .course-entry').remove();
            }
        });

        toggleEditMode(false);
    }

    // =======================
    // 8. Alerts Form Logic
    // =======================
    const alertsForm = document.getElementById('alerts-form');
    if (alertsForm) {
        alertsForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('email-input');
            const email = emailInput.value;

            if (email) {
                showModal(translations.subscriptionSuccess);
                alertsForm.reset();
            }
        });
    }

    // =======================
    // Start aplikacji
    // =======================
    (async () => {
        await loadTranslations(currentLang);
        if (form) {
            fetchJobs();
        }
    })();
});