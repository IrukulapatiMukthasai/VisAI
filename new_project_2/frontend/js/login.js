document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const accountTypeInput = document.getElementById('accountType');
    const demoButton = document.querySelector('.auth-demo');
    const googleButton = document.getElementById('googleSignInButton');
    const googleMessage = document.getElementById('googleSignInMessage');

    if (!form || !emailInput || !passwordInput || !accountTypeInput) return;

    const saveUserSession = (data) => {
        const user = data.user || {};
        const session = {
            ...user,
            name: user.name || 'VisAI User',
            email: user.email || emailInput.value.trim(),
            role: user.role || 'VisAI User',
            loggedInAt: new Date().toISOString()
        };

        localStorage.setItem('visaiUser', JSON.stringify(session));
        localStorage.setItem('visaiToken', data.token || '');
    };

    const showStatus = (message, type = 'info') => {
        if (window.showToast) {
            window.showToast(message, type);
            return;
        }

        alert(message);
    };

    const completeSignIn = (data, message) => {
        saveUserSession(data);
        showStatus(message, 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 700);
    };

    const initializeGoogleSignIn = async () => {
        if (!googleButton || !googleMessage) return;

        try {
            const apiBase = window.getApiBase ? window.getApiBase() : '';
            const configResponse = await fetch(`${apiBase}/api/auth/google/config`);
            if (!configResponse.ok) {
                throw new Error('Unable to load Google sign-in configuration.');
            }

            const { clientId } = await configResponse.json();
            if (!clientId) {
                googleMessage.textContent = 'Google sign-in is not configured. Add GOOGLE_CLIENT_ID to the server .env file.';
                return;
            }

            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://accounts.google.com/gsi/client';
                script.async = true;
                script.onload = resolve;
                script.onerror = () => reject(new Error('Google sign-in could not be loaded.'));
                document.head.appendChild(script);
            });

            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: async ({ credential }) => {
                    try {
                        const response = await fetch(`${apiBase}/api/auth/google`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                credential,
                                accountType: accountTypeInput.value
                            })
                        });
                        const data = await response.json();

                        if (!response.ok) {
                            throw new Error(data.error || 'Google sign-in failed.');
                        }

                        completeSignIn(data, 'Signed in with Google. Redirecting...');
                    } catch (error) {
                        showStatus(error.message || 'Google sign-in failed. Please try again.', 'error');
                    }
                }
            });

            window.google.accounts.id.renderButton(googleButton, {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                text: 'continue_with',
                shape: 'rectangular',
                width: Math.min(googleButton.clientWidth, 400)
            });
        } catch (error) {
            googleMessage.textContent = error.message || 'Google sign-in is temporarily unavailable.';
        }
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        if (!email || !password) {
            showStatus('Please enter both your email and password.', 'error');
            return;
        }

        if (!email.includes('@') || !email.includes('.')) {
            showStatus('Please enter a valid work email address.', 'error');
            return;
        }

        if (password.length < 6) {
            showStatus('Password must be at least 6 characters long.', 'error');
            return;
        }

        try {
            const apiBase = window.getApiBase ? window.getApiBase() : '';
            const response = await fetch(`${apiBase}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    password,
                    accountType: accountTypeInput.value
                })
            });
            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    let message = 'Invalid email or password. If you registered with Google, use Google sign-in.';
                    try {
                        const healthResponse = await fetch(`${apiBase}/api/health`);
                        if (healthResponse.ok) {
                            const health = await healthResponse.json();
                            if (typeof health.database === 'string' && health.database.toLowerCase().includes('in-memory')) {
                                message = 'Invalid email or password. The server is using temporary in-memory storage, so accounts from earlier runs may be unavailable until MongoDB reconnects.';
                            }
                        }
                    } catch (healthError) {
                        console.warn('Unable to check database mode after login failure:', healthError.message);
                    }

                    showStatus(message, 'error');
                    return;
                }
                throw new Error(data.error || 'Login failed.');
            }

            completeSignIn(data, 'Welcome back. Redirecting to your home page...');
        } catch (error) {
            showStatus(error.message || 'Unable to sign in. Please try again.', 'error');
        }
    });

    if (demoButton) {
        demoButton.addEventListener('click', () => {
            emailInput.value = 'student@visai.com';
            passwordInput.value = 'demo123';
            form.requestSubmit();
        });
    }

    initializeGoogleSignIn();
});
