document.addEventListener('DOMContentLoaded', async () => {
  const notice = document.getElementById('profileNotice');
  const accessNotice = localStorage.getItem('visaiAccessNotice');
  if (accessNotice && notice) {
    notice.textContent = accessNotice;
    notice.hidden = false;
    localStorage.removeItem('visaiAccessNotice');
  }

  document.getElementById('profileSignOut')?.addEventListener('click', () => {
    localStorage.removeItem('visaiToken');
    localStorage.removeItem('visaiUser');
    window.location.replace('login.html');
  });

  const travelForm = document.getElementById('travelDetailsForm');
  const travelStatus = document.getElementById('travelDetailsStatus');
  const saveButton = document.getElementById('saveTravelDetails');

  travelForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.textContent = 'Saving...';
    }

    try {
      const apiBase = window.getApiBase ? window.getApiBase() : '';
      const response = await window.authFetch(`${apiBase}/api/auth/profile/travel-details`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(travelForm).entries()))
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to save travel document details.');
      }

      if (travelStatus) {
        travelStatus.textContent = data.message;
        travelStatus.dataset.state = 'success';
      }
    } catch (error) {
      if (travelStatus) {
        travelStatus.textContent = error.message || 'Unable to save travel document details.';
        travelStatus.dataset.state = 'error';
      }
    } finally {
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.textContent = 'Save travel details';
      }
    }
  });

  try {
    const apiBase = window.getApiBase ? window.getApiBase() : '';
    const response = await window.authFetch(`${apiBase}/api/auth/me`);
    if (!response.ok) {
      throw new Error('Unable to load your profile. Please sign in again.');
    }

    const { user } = await response.json();
    const displayValue = (value) => value === undefined || value === null || value === '' ? 'Not set' : String(value);
    const setValue = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = displayValue(value);
    };

    setValue('profileName', user.name);
    setValue('profileEmail', user.email);
    const roleLabels = {
      student: 'Student',
      dso_officer: 'DSO officer',
      compliance_admin: 'Administrator',
      auditor: 'Auditor'
    };
    setValue('profileRole', roleLabels[user.role] || 'Standard user');
    setValue('profileInstitution', user.institution);
    setValue('profileLanguage', user.languageName || user.preferredLanguage);
    setValue(
      'profileVoice',
      `${user.voiceEnabled ? 'Enabled' : 'Disabled'} | ${user.autoSpeak ? 'Auto-speak on' : 'Auto-speak off'} | Speed ${displayValue(user.voiceSpeed)}`
    );

    const formatDateInput = (value) => {
      if (!value) return '';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
    };
    const setInputValue = (id, value) => {
      const input = document.getElementById(id);
      if (input) input.value = value || '';
    };

    setInputValue('visaType', user.visaType);
    setInputValue('visaValidFrom', formatDateInput(user.visaValidFrom));
    setInputValue('visaValidUntil', formatDateInput(user.visaValidUntil));
    setInputValue('passportType', user.passportType);
    setInputValue('passportValidUntil', formatDateInput(user.passportValidUntil));

    const created = user.createdAt ? new Date(user.createdAt) : null;
    setValue('profileCreated', created && !Number.isNaN(created.getTime()) ? created.toLocaleDateString() : 'Not available');

    const adminCard = document.getElementById('adminProfileCard');
    if (adminCard) adminCard.hidden = user.role !== 'compliance_admin';
  } catch (error) {
    if (notice) {
      notice.textContent = error.message || 'Unable to load your profile.';
      notice.hidden = false;
    }
  }
});
