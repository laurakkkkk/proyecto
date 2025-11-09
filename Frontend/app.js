// Configuración de la API
const API_URL = 'https://frontend2-kp7t.onrender.com'; // Cambiar en producción a tu URL de Render

// ==================== UTILIDADES ====================

function showAlert(containerId, message, type) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = `<div class="alert ${type}">${message}</div>`;
    setTimeout(() => container.innerHTML = '', 5000);
  }
}

function hideAllSections() {
  const sections = document.querySelectorAll('main section');
  sections.forEach(section => section.classList.add('hidden'));
}

function showSection(sectionId) {
  hideAllSections();
  const section = document.getElementById(sectionId);
  if (section) {
    section.classList.remove('hidden');
  }
}

function updateAuthButtons() {
  const token = localStorage.getItem('token');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');
  const btnLogout = document.getElementById('btn-logout');
  
  if (btnLogin && btnRegister && btnLogout) {
    if (token) {
      btnLogin.style.display = 'none';
      btnRegister.style.display = 'none';
      btnLogout.style.display = 'block';
    } else {
      btnLogin.style.display = 'block';
      btnRegister.style.display = 'block';
      btnLogout.style.display = 'none';
    }
  }
}

// ==================== NAVEGACIÓN ====================

function goToRegister() {
  window.location.href = 'register.html';
}

function goToLogin() {
  window.location.href = 'login.html';
}

function goToHome() {
  window.location.href = 'index.html';
}

function goToReviews() {
  if (document.getElementById('reviews-section')) {
    showSection('reviews-section');
    loadAllReviews();
  }
}

// ==================== AUTENTICACIÓN ====================

async function handleRegister(e) {
  e.preventDefault();
  
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;
  const passwordConfirm = document.getElementById('register-password-confirm');
  
  // Validar confirmación de contraseña si existe el campo
  if (passwordConfirm && password !== passwordConfirm.value) {
    showAlert('register-alert', 'Las contraseñas no coinciden', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    
    if (response.ok) {
      showAlert('register-alert', '¡Registro exitoso! Redirigiendo al inicio de sesión...', 'success');
      setTimeout(() => window.location.href = 'login.html', 2000);
    } else {
      showAlert('register-alert', data.detail || 'Error al registrarse', 'error');
    }
  } catch (error) {
    showAlert('register-alert', 'Error de conexión con el servidor', 'error');
    console.error('Error:', error);
  }
}

async function handleLogin(e) {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    const response = await fetch(`${API_URL}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData
    });

    const data = await response.json();
    
    if (response.ok) {
      localStorage.setItem('token', data.access_token);
      showAlert('login-alert', '¡Inicio de sesión exitoso! Redirigiendo...', 'success');
      setTimeout(() => window.location.href = 'index.html', 1500);
    } else {
      showAlert('login-alert', data.detail || 'Credenciales incorrectas', 'error');
    }
  } catch (error) {
    showAlert('login-alert', 'Error de conexión con el servidor', 'error');
    console.error('Error:', error);
  }
}

function handleLogout() {
  localStorage.removeItem('token');
  updateAuthButtons();
  goToHome();
}

// ==================== RESEÑAS ====================

async function handleReviewSubmit(e) {
  e.preventDefault();
  
  const producto = document.getElementById('product-name').value;
  const texto_reseña = document.getElementById('review-text').value;
  const token = localStorage.getItem('token');

  if (!token) {
    showAlert('review-alert', 'Debes iniciar sesión primero', 'error');
    setTimeout(() => goToLogin(), 2000);
    return;
  }

  try {
    const response = await fetch(`${API_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ producto, texto_reseña })
    });

    const data = await response.json();
    
    if (response.ok) {
      showAlert('review-alert', '¡Reseña publicada exitosamente!', 'success');
      document.getElementById('review-form').reset();
    } else {
      if (response.status === 401) {
        showAlert('review-alert', 'Sesión expirada. Por favor, inicia sesión nuevamente.', 'error');
        setTimeout(() => {
          localStorage.removeItem('token');
          goToLogin();
        }, 2000);
      } else {
        showAlert('review-alert', data.detail || 'Error al publicar reseña', 'error');
      }
    }
  } catch (error) {
    showAlert('review-alert', 'Error de conexión con el servidor', 'error');
    console.error('Error:', error);
  }
}

async function loadAllReviews() {
  const reviewsList = document.getElementById('reviews-list');
  if (!reviewsList) return;
  
  reviewsList.innerHTML = '<div class="loading">Cargando reseñas</div>';

  try {
    const response = await fetch(`${API_URL}/reviews/todos/todas`);
    const reviews = await response.json();

    if (reviews.length === 0) {
      reviewsList.innerHTML = '<p style="text-align: center; color: #999;">No hay reseñas aún. ¡Sé el primero en publicar!</p>';
      return;
    }

    reviewsList.innerHTML = reviews.map(review => `
      <div class="review-card">
        <h3>${escapeHtml(review.producto)}</h3>
        <p>${escapeHtml(review.texto_reseña)}</p>
        <span class="sentiment ${review.sentimiento}">${review.sentimiento.toUpperCase()}</span>
      </div>
    `).join('');
  } catch (error) {
    reviewsList.innerHTML = '<p style="text-align: center; color: #ef4444;">Error al cargar reseñas</p>';
    console.error('Error:', error);
  }
}

async function searchReviews() {
  const producto = document.getElementById('search-product').value.trim();
  
  if (!producto) {
    loadAllReviews();
    return;
  }

  const reviewsList = document.getElementById('reviews-list');
  if (!reviewsList) return;
  
  reviewsList.innerHTML = '<div class="loading">Buscando reseñas</div>';

  try {
    const response = await fetch(`${API_URL}/reviews/${encodeURIComponent(producto)}`);
    const reviews = await response.json();

    if (reviews.length === 0) {
      reviewsList.innerHTML = `<p style="text-align: center; color: #999;">No se encontraron reseñas para "${escapeHtml(producto)}"</p>`;
      return;
    }

    reviewsList.innerHTML = reviews.map(review => `
      <div class="review-card">
        <h3>${escapeHtml(review.producto)}</h3>
        <p>${escapeHtml(review.texto_reseña)}</p>
        <span class="sentiment ${review.sentimiento}">${review.sentimiento.toUpperCase()}</span>
      </div>
    `).join('');
  } catch (error) {
    reviewsList.innerHTML = '<p style="text-align: center; color: #ef4444;">Error al buscar reseñas</p>';
    console.error('Error:', error);
  }
}

// Función para escapar HTML y prevenir XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==================== INICIALIZACIÓN ====================

document.addEventListener('DOMContentLoaded', () => {
  updateAuthButtons();
  
  // Event listeners para navegación
  const btnHome = document.getElementById('btn-home');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');
  const btnReviews = document.getElementById('btn-reviews');
  const btnLogout = document.getElementById('btn-logout');
  
  if (btnHome) btnHome.addEventListener('click', () => showSection('home-section'));
  if (btnLogin) btnLogin.addEventListener('click', goToLogin);
  if (btnRegister) btnRegister.addEventListener('click', goToRegister);
  if (btnReviews) btnReviews.addEventListener('click', goToReviews);
  if (btnLogout) btnLogout.addEventListener('click', handleLogout);
  
  // Event listener para formulario de reseñas
  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    reviewForm.addEventListener('submit', handleReviewSubmit);
  }
  
  // Event listener para búsqueda
  const searchButton = document.getElementById('search-button');
  if (searchButton) {
    searchButton.addEventListener('click', searchReviews);
  }
  
  const searchInput = document.getElementById('search-product');
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') searchReviews();
    });
  }
  
  // Si estamos en la página de inicio y hay token, mostrar sección de reseñas
  const token = localStorage.getItem('token');
  if (token && document.getElementById('review-section')) {
    showSection('review-section');
  }
});
