// Professional Syrian Currency Converter
// Enhanced with animations, haptic feedback, and professional UX

const BANKNOTES = [
  { value: 500, img: "img/500.png", count: 0, name: "خمسمائة ليرة" },
  { value: 200, img: "img/200.png", count: 0, name: "مائتين ليرة" },
  { value: 100, img: "img/100.png", count: 0, name: "مائة ليرة" },
  { value: 50, img: "img/50.png", count: 0, name: "خمسين ليرة" },
  { value: 25, img: "img/25.png", count: 0, name: "خمس وعشرين ليرة" },
  { value: 10, img: "img/10.png", count: 0, name: "عشرة ليرات" }
];

// DOM Elements
const oldAmountInput = document.getElementById("oldAmount");
const displayForeign = document.getElementById("displayForeign");
const displayNew = document.getElementById("displayNew");
const paymentSection = document.getElementById("payment-section");
const banknotesContainer = document.getElementById("banknotes-container");
const remainderMsg = document.getElementById("remainder-msg");
const remainderAmount = document.getElementById("remainder-amount");
const errorMsg = document.getElementById("error-msg");
const showRatesBtn = document.getElementById("show-rates-btn");
const ratesContainer = document.getElementById("rates-container");
const closeRatesBtn = document.getElementById("close-rates-btn");
const ratesIframe = document.getElementById("rates-iframe");
const aboutModal = document.getElementById("about-modal");
const openAboutBtn = document.getElementById("open-about-btn");
const closeModalBtn = document.getElementById("close-modal-btn");
const themeToggleBtn = document.getElementById("theme-toggle");
const iconMoon = document.querySelector(".icon-moon");
const iconSun = document.querySelector(".icon-sun");
const exchangeRateInput = document.getElementById("exchangeRateInput");
const currencyRadios = document.querySelectorAll('input[name="currency"]');
const foreignLabel = document.getElementById("foreignLabel");
const rateLabel = document.getElementById("rateLabel");

// Analytics Debounce Timer
let analyticsTimer;
let isCalculating = false;

// Currency Configuration
const DEFAULT_RATES = {
  USD: 11890,
  EUR: 13929,
  TRY: 274
};

const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  TRY: "₺"
};

const CURRENCY_LABELS = {
  USD: "تقريباً بالدولار",
  EUR: "تقريباً باليورو",
  TRY: "تقريباً بالليرة التركية"
};

const CURRENCY_NAMES = {
  USD: "الدولار الأمريكي",
  EUR: "اليورو",
  TRY: "الليرة التركية"
};

let currentRate = DEFAULT_RATES.USD;
let currentCurrency = "USD";

// ================= HELPER FUNCTIONS =================

/**
 * Convert Arabic-Indic numerals to English numerals
 */
function toEnglishDigits(str) {
  return str.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

/**
 * Animate number changes smoothly
 */
function animateValue(element, newValue, duration = 600) {
  const oldValue = parseFloat(element.textContent.replace(/[^0-9.-]+/g, '')) || 0;
  const diff = newValue - oldValue;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Smooth easing function
    const easeOutCubic = 1 - Math.pow(1 - progress, 3);
    const current = oldValue + diff * easeOutCubic;
    
    // Format with commas
    element.textContent = Math.round(current).toLocaleString('en-US');
    
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  
  requestAnimationFrame(update);
}

/**
 * Show professional notification
 */
function showNotification(message, type = 'info', duration = 3000) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  
  const icons = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  };
  
  notification.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.75rem;">
      <span style="font-size: 1.2rem;">${icons[type] || icons.info}</span>
      <span>${message}</span>
    </div>
  `;
  
  notification.style.cssText = `
    position: fixed;
    top: 1.5rem;
    right: 1.5rem;
    background: var(--card-white);
    border-left: 4px solid ${type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : type === 'warning' ? '#d97706' : '#3b82f6'};
    padding: 1rem 1.25rem;
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.15);
    max-width: 320px;
    z-index: 9999;
    animation: slideInRight 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    font-weight: 600;
    font-size: 0.95rem;
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after duration
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    setTimeout(() => notification.remove(), 300);
  }, duration);
  
  // Haptic feedback for mobile
  if (navigator.vibrate && type === 'error') {
    navigator.vibrate([50, 50, 50]);
  }
}

/**
 * Track user interactions professionally
 */
function trackUserInteraction(action, details = {}) {
  if (window.appInsights) {
    window.appInsights.trackEvent({
      name: `user_${action}`,
      properties: {
        ...details,
        timestamp: new Date().toISOString(),
        theme: document.documentElement.getAttribute("data-theme") || 'light',
        currency: currentCurrency,
        rate: currentRate
      }
    });
  }
}

/**
 * Preload images for better UX
 */
function preloadBanknoteImages() {
  BANKNOTES.forEach(note => {
    const img = new Image();
    img.src = note.img;
    img.onload = () => {
      console.log(`✓ Preloaded: ${note.value} L.S`);
    };
    img.onerror = () => {
      console.warn(`✗ Failed to load: ${note.value} L.S`);
      // Use placeholder
      note.img = `https://via.placeholder.com/150/94a3b8/1e293b?text=${note.value}+L.S`;
    };
  });
}

/**
 * Format number with professional formatting
 */
function formatCurrency(value, currency = currentCurrency) {
  const symbol = CURRENCY_SYMBOLS[currency];
  
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(2)}M ${symbol}`;
  } else if (value >= 1000) {
    return `${(value / 1000).toFixed(2)}K ${symbol}`;
  } else {
    return `${value.toLocaleString('en-US', { 
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    })} ${symbol}`;
  }
}

// ================= INPUT HANDLING =================

oldAmountInput.addEventListener("input", (e) => {
  if (isCalculating) return;
  
  let value = e.target.value.trim();
  const cursorPosition = e.target.selectionStart;
  
  // Convert Arabic numerals to English
  value = toEnglishDigits(value);
  
  // Remove all non-digits except commas
  let cleanValue = value.replace(/[^\d,]/g, '');
  
  // Ensure proper comma placement
  const parts = cleanValue.split(',');
  if (parts.length > 1) {
    cleanValue = parts[0] + ',' + parts.slice(1).join('');
  }
  
  // Format with commas while typing
  const rawValue = cleanValue.replace(/,/g, '');
  if (rawValue === "") {
    resetUI();
    return;
  }
  
  if (!/^\d+$/.test(rawValue)) {
    errorMsg.classList.remove("hidden");
    showNotification("يرجى إدخال أرقام فقط", "error");
    return;
  }
  
  errorMsg.classList.add("hidden");
  
  const oldAmount = parseInt(rawValue, 10);
  
  // Format input with commas
  const formattedValue = oldAmount.toLocaleString('en-US');
  if (oldAmountInput.value !== formattedValue) {
    oldAmountInput.value = formattedValue;
    // Restore cursor position
    oldAmountInput.setSelectionRange(cursorPosition, cursorPosition);
  }
  
  // Calculate new amount
  const newAmount = Math.round(oldAmount / 100);
  
  // Animate the value change
  animateValue(displayNew, newAmount);
  
  // Update foreign currency display
  updateForeignDisplay();
  
  // Calculate payment distribution
  calculatePayment(newAmount);
  
  // Track usage with debounce
  clearTimeout(analyticsTimer);
  analyticsTimer = setTimeout(() => {
    trackUserInteraction('calculate_amount', { 
      old_amount: oldAmount,
      new_amount: newAmount,
      currency: currentCurrency,
      rate: currentRate
    });
  }, 1500);
});

oldAmountInput.addEventListener("focus", () => {
  oldAmountInput.parentElement.classList.add('focused');
});

oldAmountInput.addEventListener("blur", () => {
  oldAmountInput.parentElement.classList.remove('focused');
});

// ================= CURRENCY SWITCHING =================

currencyRadios.forEach(radio => {
  radio.addEventListener("change", (e) => {
    const newCurrency = e.target.value;
    currentCurrency = newCurrency;
    currentRate = DEFAULT_RATES[newCurrency];
    
    // Update UI elements
    if (exchangeRateInput) {
      exchangeRateInput.value = currentRate;
    }
    
    if (foreignLabel) {
      foreignLabel.textContent = CURRENCY_LABELS[newCurrency];
    }
    
    if (rateLabel) {
      const currencyName = CURRENCY_NAMES[newCurrency];
      rateLabel.innerHTML = `سعر صرف ${currencyName} <span style="color: #ef4444;">(يرجى تعديله حسب السوق)</span>`;
    }
    
    // Recalculate and update display
    updateForeignDisplay();
    
    // Show notification
    showNotification(`تم التبديل إلى ${CURRENCY_NAMES[newCurrency]}`, "success");
    
    // Visual feedback
    const chip = e.target.nextElementSibling;
    chip.style.transform = 'scale(0.95)';
    setTimeout(() => chip.style.transform = '', 150);
    
    // Track event
    trackUserInteraction('switch_currency', { 
      from: currentCurrency, 
      to: newCurrency 
    });
  });
});

// ================= EXCHANGE RATE INPUT =================

if (exchangeRateInput) {
  exchangeRateInput.addEventListener("input", () => {
    let value = exchangeRateInput.value;
    
    // Convert Arabic numerals to English
    value = toEnglishDigits(value);
    
    // Remove non-digits
    const cleanValue = value.replace(/[^\d]/g, '');
    
    const val = parseInt(cleanValue, 10);
    if (!isNaN(val) && val > 0) {
      currentRate = val;
      updateForeignDisplay();
      
      // Show rate update notification
      if (val !== DEFAULT_RATES[currentCurrency]) {
        showNotification(`تم تحديث سعر الصرف إلى ${val.toLocaleString()}`, "info");
      }
    }
  });
}

// ================= FOREIGN CURRENCY DISPLAY =================

function updateForeignDisplay() {
  if (!currentRate || currentRate === 0) return;
  
  const rawValue = oldAmountInput.value.replace(/,/g, '');
  const amount = parseInt(rawValue, 10);
  
  if (!isNaN(amount) && amount > 0) {
    const foreignValue = amount / currentRate;
    const symbol = CURRENCY_SYMBOLS[currentCurrency];
    
    if (displayForeign) {
      // Use professional formatting
      const formattedValue = foreignValue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
      
      displayForeign.textContent = `≈ ${formattedValue} ${symbol}`;
      
      // Add subtle animation
      displayForeign.style.opacity = '0.7';
      setTimeout(() => displayForeign.style.opacity = '1', 150);
      
      // Add animation class
      displayForeign.classList.add('animate');
      setTimeout(() => displayForeign.classList.remove('animate'), 600);
    }
  } else {
    if (displayForeign) {
      const symbol = CURRENCY_SYMBOLS[currentCurrency];
      displayForeign.textContent = `0 ${symbol}`;
    }
  }
}

// ================= BANKNOTE MANAGEMENT =================

function updateNoteCount(index, delta) {
  const rawValue = oldAmountInput.value.replace(/,/g, '');
  if (!rawValue) return;
  
  const oldAmount = parseInt(toEnglishDigits(rawValue), 10);
  const targetAmount = Math.round(oldAmount / 100);
  
  const note = BANKNOTES[index];
  
  // Calculate current total from notes
  let currentTotal = 0;
  BANKNOTES.forEach(n => currentTotal += n.value * n.count);
  
  if (delta > 0) {
    // Check if adding this note exceeds the target
    if (currentTotal + note.value > targetAmount) {
      showNotification(`لا يمكن إضافة ${note.value} ليرة - تجاوز المبلغ المستهدف`, "warning");
      return;
    }
  }
  
  const newCount = note.count + delta;
  if (newCount >= 0) {
    note.count = newCount;
    renderBanknotes();
    updateRemainderDisplay(targetAmount);
    
    // Haptic feedback for mobile
    if (navigator.vibrate) {
      navigator.vibrate(30);
    }
    
    // Track interaction
    trackUserInteraction('adjust_banknote', {
      note_value: note.value,
      delta: delta,
      new_count: newCount
    });
  }
}

function updateRemainderDisplay(targetAmount) {
  let currentTotal = 0;
  BANKNOTES.forEach(n => currentTotal += n.value * n.count);
  
  const remaining = targetAmount - currentTotal;
  
  if (remaining > 0) {
    remainderMsg.classList.remove("hidden");
    
    // Create progress bar
    const progress = ((currentTotal / targetAmount) * 100).toFixed(0);
    
    // Check if the remainder is small (like < 10) which implies "unpayable"
    if (remaining < 10) {
      remainderMsg.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span>⚠️</span>
          <span>يوجد باقي <strong id="remainder-amount">${remaining}</strong> ليرة. لا توجد فئة 5 ليرة أو أقل.</span>
        </div>
        <div class="remainder-progress">
          <div class="remainder-progress-fill" style="width: ${progress}%"></div>
        </div>
        <div style="font-size: 0.8rem; margin-top: 0.25rem; opacity: 0.8;">
          ${progress}% مكتمل
        </div>
      `;
    } else {
      remainderMsg.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span>⚠️</span>
          <span>المتبقي: <strong id="remainder-amount">${remaining}</strong> ل.س</span>
        </div>
        <div class="remainder-progress">
          <div class="remainder-progress-fill" style="width: ${progress}%"></div>
        </div>
        <div style="font-size: 0.8rem; margin-top: 0.25rem; opacity: 0.8;">
          ${progress}% مكتمل - ${currentTotal.toLocaleString()} من ${targetAmount.toLocaleString()} ليرة
        </div>
      `;
    }
  } else {
    remainderMsg.classList.add("hidden");
    
    // Show completion notification
    if (currentTotal === targetAmount && targetAmount > 0) {
      showNotification("✅ تم تحديد المبلغ بالكامل!", "success", 2000);
    }
  }
}

function calculatePayment(amount) {
  isCalculating = true;
  
  let remaining = Math.floor(amount);
  
  // Reset counts
  BANKNOTES.forEach(note => note.count = 0);
  
  // Calculate optimal distribution
  BANKNOTES.forEach(note => {
    const count = Math.floor(remaining / note.value);
    note.count = count;
    remaining -= count * note.value;
  });

  // Special handling for 25 and 10 denominations
  if (remaining > 0) {
    // Try to optimize by reducing 25 and adding 10s
    for (let i = 0; i < BANKNOTES.length; i++) {
      if (BANKNOTES[i].value === 25 && BANKNOTES[i].count > 0) {
        const nextNote = BANKNOTES.find(n => n.value === 10);
        if (nextNote && remaining + 25 <= nextNote.value * 3) {
          BANKNOTES[i].count--;
          nextNote.count += Math.ceil((remaining + 25) / 10);
          remaining = 0;
          break;
        }
      }
    }
  }

  renderBanknotes();
  updateRemainderDisplay(amount);
  
  paymentSection.classList.remove("hidden");
  
  // Animate the payment section
  paymentSection.style.opacity = '0';
  paymentSection.style.transform = 'translateY(20px)';
  setTimeout(() => {
    paymentSection.style.opacity = '1';
    paymentSection.style.transform = 'translateY(0)';
    paymentSection.style.transition = 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
  }, 100);
  
  setTimeout(() => isCalculating = false, 300);
}

function renderBanknotes() {
  banknotesContainer.innerHTML = "";
  
  BANKNOTES.forEach((note, index) => {
    const card = document.createElement("div");
    let classes = "banknote-card";
    if (note.count > 0) classes += " active";
    
    card.className = classes;
    card.setAttribute("data-value", note.value);
    card.setAttribute("data-count", note.count);
    card.setAttribute("aria-label", `${note.name} - ${note.count} ورقة`);
    
    // Main click increments
    card.onclick = (e) => {
      // Prevent triggering if clicking the decrement button
      if (e.target.closest('.note-decrement')) return;
      updateNoteCount(index, 1);
    };
    
    let decrementBtnHtml = '';
    if (note.count > 0) {
      decrementBtnHtml = `
        <button class="note-decrement" 
                onclick="event.stopPropagation(); updateNoteCount(${index}, -1)"
                aria-label="تقليل عدد ${note.name}">
          −
        </button>`;
    }
    
    card.innerHTML = `
      <div class="note-image-wrapper">
        <img src="${note.img}" 
             alt="${note.name}" 
             loading="lazy"
             onerror="this.src='https://via.placeholder.com/150/94a3b8/1e293b?text=${note.value}+L.S'">
        ${note.count > 0 ? `
          <span class="note-badge" aria-live="polite">
            ${note.count} ورقة
          </span>
        ` : ''}
        ${decrementBtnHtml}
      </div>
      <div class="note-label">${note.value.toLocaleString()} ل.س</div>
    `;
    
    banknotesContainer.appendChild(card);
  });
}

// ================= EXTERNAL RATES =================

if (showRatesBtn && ratesContainer && closeRatesBtn) {
  showRatesBtn.addEventListener("click", () => {
    showRatesBtn.classList.add("hidden");
    ratesContainer.classList.remove("hidden");
    
    // Show loading state
    const iframeWrapper = document.querySelector('.iframe-wrapper');
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'rates-loading';
    iframeWrapper.appendChild(loadingDiv);
    
    // Set src only when clicked
    if (!ratesIframe.src) {
      ratesIframe.src = "https://sp-today.com/currency/us_dollar";
    }
    
    // Remove loading indicator when iframe loads
    ratesIframe.onload = () => {
      loadingDiv.remove();
      showNotification("تم تحميل أسعار العملات بنجاح", "success");
    };
    
    ratesIframe.onerror = () => {
      loadingDiv.remove();
      showNotification("تعذر تحميل أسعار العملات - تحقق من اتصالك بالإنترنت", "error");
    };
    
    trackUserInteraction('view_external_rates');
  });

  closeRatesBtn.addEventListener("click", () => {
    ratesContainer.classList.add("hidden");
    showRatesBtn.classList.remove("hidden");
  });
}

// ================= RESET UI =================

function resetUI() {
  // Animate values to zero
  animateValue(displayNew, 0);
  animateValue(displayForeign, 0);
  
  // Add visual feedback
  const resultCards = document.querySelectorAll('.result-card');
  resultCards.forEach(card => {
    card.style.transform = 'scale(0.98)';
    setTimeout(() => card.style.transform = '', 200);
  });
  
  // Hide payment section with fade out
  paymentSection.style.opacity = '0.5';
  paymentSection.style.transform = 'translateY(10px)';
  setTimeout(() => {
    paymentSection.classList.add("hidden");
    paymentSection.style.opacity = '1';
    paymentSection.style.transform = 'translateY(0)';
  }, 300);
  
  errorMsg.classList.add("hidden");
  
  // Reset banknote counts
  BANKNOTES.forEach(note => note.count = 0);
  
  trackUserInteraction('reset_ui');
}

// ================= MODAL MANAGEMENT =================

if (openAboutBtn && aboutModal && closeModalBtn) {
  openAboutBtn.addEventListener("click", () => {
    aboutModal.classList.remove("hidden");
    document.body.style.overflow = 'hidden'; // Prevent scrolling
    
    trackUserInteraction('open_about');
  });

  closeModalBtn.addEventListener("click", () => {
    aboutModal.classList.add("hidden");
    document.body.style.overflow = ''; // Restore scrolling
  });

  // Close when clicking outside the modal content
  aboutModal.addEventListener("click", (e) => {
    if (e.target === aboutModal) {
      aboutModal.classList.add("hidden");
      document.body.style.overflow = '';
    }
  });
  
  // Close with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !aboutModal.classList.contains('hidden')) {
      aboutModal.classList.add("hidden");
      document.body.style.overflow = '';
    }
  });
}

// ================= THEME MANAGEMENT =================

// Check for saved user preference
const currentTheme = localStorage.getItem("theme") || 
                    (window.matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light");

document.documentElement.setAttribute("data-theme", currentTheme);
if (currentTheme === "dark") {
  iconMoon.classList.add("hidden");
  iconSun.classList.remove("hidden");
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    // Add click animation
    themeToggleBtn.style.transform = 'scale(0.9)';
    setTimeout(() => themeToggleBtn.style.transform = '', 150);
    
    let theme = "light";
    if (document.documentElement.getAttribute("data-theme") !== "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      theme = "dark";
      iconMoon.classList.add("hidden");
      iconSun.classList.remove("hidden");
      showNotification("تم التبديل إلى الوضع الداكن 🌙", "success");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
      iconMoon.classList.remove("hidden");
      iconSun.classList.add("hidden");
      showNotification("تم التبديل إلى الوضع الفاتح ☀️", "success");
    }
    
    localStorage.setItem("theme", theme);
    trackUserInteraction('toggle_theme', { theme: theme });
  });
}

// ================= INITIALIZATION =================

document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 Syrian Currency Converter - Professional Edition v2.1");
  console.log("💡 Tips: Try changing the currency or adjusting the exchange rate!");
  
  // Preload images
  preloadBanknoteImages();
  
  // Initialize exchange rate input
  if (exchangeRateInput) {
    exchangeRateInput.value = currentRate;
  }
  
  // Update foreign display initially
  updateForeignDisplay();
  
  // Add keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + / to focus input
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
      e.preventDefault();
      oldAmountInput.focus();
      oldAmountInput.select();
      showNotification("لوحة المفاتيح: Ctrl+/ للتركيز على حقل الإدخال", "info", 2000);
    }
    
    // Escape to clear input
    if (e.key === 'Escape' && document.activeElement === oldAmountInput) {
      oldAmountInput.value = '';
      resetUI();
      showNotification("تم مسح الحقل", "info", 1500);
    }
  });
  
  // Add tooltip for input field
  oldAmountInput.addEventListener('mouseenter', () => {
    if (!oldAmountInput.value) {
      showNotification("أدخل المبلغ القديم بالليرات السورية", "info", 2000);
    }
  });
  
  // Track page view
  if (window.appInsights) {
    window.appInsights.trackPageView({
      name: 'Professional Currency Converter',
      properties: {
        theme: currentTheme,
        currency: currentCurrency,
        rate: currentRate,
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language
      }
    });
  }
  
  // Show welcome notification after a delay
  setTimeout(() => {
    showNotification("مرحباً! يمكنك تعديل سعر الصرف يدوياً حسب السوق الحالي. 💱", "info", 4000);
  }, 1500);
  
  // Add click effects to all buttons
  document.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', function(e) {
      // Create ripple effect
      const ripple = document.createElement('span');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.cssText = `
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.7);
        transform: scale(0);
        animation: ripple 0.6s linear;
        width: ${size}px;
        height: ${size}px;
        top: ${y}px;
        left: ${x}px;
        pointer-events: none;
      `;
      
      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);
      
      setTimeout(() => ripple.remove(), 600);
    });
  });
  
  // Add CSS for ripple effect
  const style = document.createElement('style');
  style.textContent = `
    @keyframes ripple {
      to {
        transform: scale(4);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
  
  console.log("✅ Application initialized successfully");
});

// ================= ERROR HANDLING =================

window.addEventListener('error', function(e) {
  console.error('Application error:', e.error);
  
  showNotification("حدث خطأ غير متوقع. يرجى تحديث الصفحة.", "error");
  
  if (window.appInsights) {
    window.appInsights.trackException({
      exception: e.error,
      severityLevel: 3 // Error
    });
  }
});

// ================= PWA OFFLINE SUPPORT =================

window.addEventListener('online', () => {
  showNotification("تم استعادة الاتصال بالإنترنت ✅", "success");
});

window.addEventListener('offline', () => {
  showNotification("أنت غير متصل بالإنترنت. بعض الميزات قد لا تعمل.", "warning", 5000);
});

// ================= COPY TO CLIPBOARD (Optional Enhancement) =================

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('result-card')) {
    const value = e.target.querySelector('.value').textContent;
    const label = e.target.querySelector('.label').textContent;
    
    navigator.clipboard.writeText(`${label}: ${value}`).then(() => {
      showNotification("تم نسخ النتيجة إلى الحافظة 📋", "success", 1500);
    }).catch(err => {
      console.log('Failed to copy: ', err);
    });
  }
});

// Export functions for debugging (optional)
window.currencyConverter = {
  getBanknotes: () => BANKNOTES,
  getCurrentRate: () => currentRate,
  getCurrentCurrency: () => currentCurrency,
  calculatePayment,
  resetUI,
  showNotification,
  trackUserInteraction
};