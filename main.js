// main.js

document.addEventListener('DOMContentLoaded', () => {
    // 1. Sticky Navbar Effect
    const header = document.getElementById('main-header');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Handle initial state if page is refreshed
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    }

    // 2. Form handler (Google Sheets + WhatsApp Integration)
    // Pega aquí la URL Web App de Google Apps Script si deseas usar Google Sheets también:
    const scriptURL = 'https://script.google.com/macros/s/AKfycbxx68MNRZfWZ22aGJC0XKsZE5nRIEcBaouu4K-UW4m0_x4KlOPFnekxmOrawOPZdES4Tg/exec';
    const form = document.getElementById('order-form');

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const btn = form.querySelector('button');
            const originalText = btn.textContent;
            btn.textContent = "Guardando...";
            btn.disabled = true;

            // Capturar los valores
            const nombre = document.getElementById('name').value;
            const ciudad = document.getElementById('city').value;
            const telefono = document.getElementById('phone').value;
            const mensaje = document.getElementById('message').value;

            // --- 1. LÓGICA EXCLUSIVA DE GOOGLE SHEETS ---
            let data = new FormData();
            data.append('Fecha', new Date().toLocaleString());
            data.append('Nombre', nombre);
            data.append('Ciudad', ciudad);
            data.append('Telefono', telefono);
            data.append('Mensaje', mensaje);

            fetch(scriptURL, { 
                method: 'POST', 
                body: data,
                mode: 'no-cors' // Importante para Google Apps Script
            })
                .then(response => console.log('Petición a Google Sheets enviada de fondo.'))
                .catch(error => console.error('Error en fetch a Google', error));

            // --- 2. LÓGICA DE WHATSAPP ---
            const textoFormateado = `Hola, mi nombre es *${nombre}* de *${ciudad}*.%0AMi teléfono de contacto es ${telefono}.%0A%0AEstoy interesado/a en lo siguiente:%0A${mensaje}`;
            const numeroWhatsApp = "573009660897";
            const urlWhatsApp = `https://api.whatsapp.com/send?phone=${numeroWhatsApp}&text=${textoFormateado}`;

            // Redirigir a WhatsApp
            window.open(urlWhatsApp, '_blank');

            // Limpiar formulario al terminar
            setTimeout(() => {
                form.reset();
                btn.textContent = originalText;
                btn.disabled = false;
            }, 2000);
        });
    }

    // 3. Optional: Mobile menu toggle functionality
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');

    if (mobileBtn) {
        mobileBtn.addEventListener('click', () => {
            if (navLinks.style.display === 'flex') {
                navLinks.style.display = 'none';
            } else {
                navLinks.style.display = 'flex';
                navLinks.style.flexDirection = 'column';
                navLinks.style.position = 'absolute';
                navLinks.style.top = '100%';
                navLinks.style.left = '0';
                navLinks.style.width = '100%';
                navLinks.style.backgroundColor = 'rgba(255, 255, 255, 0.98)';
                navLinks.style.padding = '1rem 0';
                navLinks.style.boxShadow = '0 10px 20px rgba(0,0,0,0.1)';

                // Color override for mobile nav
                const links = navLinks.querySelectorAll('a');
                links.forEach(l => l.style.color = 'var(--color-primary)');
            }
        });
    }

    // 4. Search logic & Filters
    const searchInput = document.getElementById('search-input');
    const filterBtns = document.querySelectorAll('.filter-btn');

    function applyFilters() {
        const term = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const activeFilter = document.querySelector('.filter-btn.active')?.dataset.filter || 'all';
        
        const productCards = document.querySelectorAll('.product-card');
        productCards.forEach(card => {
            const category = card.dataset.category || 'General';
            const title = card.querySelector('h3').textContent.toLowerCase();
            
            const matchesFilter = activeFilter === 'all' || category === activeFilter;
            const matchesSearch = title.includes(term);

            if (matchesFilter && matchesSearch) {
                card.style.display = 'flex';
            } else {
                card.style.display = 'none';
            }
        });
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);

    if (filterBtns) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                applyFilters();
            });
        });
    }

    // 5. Shopping Cart Logic & Memory
    let cart = JSON.parse(localStorage.getItem('egeo_cart')) || [];
    const floatingCartBtn = document.getElementById('floating-cart-btn');
    const cartSidebar = document.getElementById('cart-sidebar');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartCount = document.getElementById('cart-count');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const checkoutBtn = document.getElementById('checkout-btn');

    function formatPrice(amount) {
        return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(amount);
    }

    function updateCartUI() {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        const clearCartBtn = document.getElementById('clear-cart-btn');

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Tu carrito está vacío.</p>';
            checkoutBtn.disabled = true;
            cartCount.textContent = '0';
            cartCount.style.display = 'none';
            cartTotalPrice.textContent = formatPrice(0);
            if(clearCartBtn) clearCartBtn.style.display = "none";
        } else {
            checkoutBtn.disabled = false;
            cartCount.style.display = 'block';
            cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
            if(clearCartBtn) clearCartBtn.style.display = "inline-block";
            
            cart.forEach((item, index) => {
                total += item.price * item.quantity;
                const itemHTML = `
                    <div class="cart-item">
                        <div class="cart-item-info">
                            <h4>${item.name}</h4>
                            <span class="cart-item-price">${formatPrice(item.price * item.quantity)}</span>
                        </div>
                        <div class="cart-item-controls">
                            <button class="qty-btn" data-index="${index}" data-action="minus">-</button>
                            <span>${item.quantity}</span>
                            <button class="qty-btn" data-index="${index}" data-action="plus">+</button>
                            <button class="remove-item-btn" data-index="${index}">🗑️</button>
                        </div>
                    </div>
                `;
                cartItemsContainer.insertAdjacentHTML('beforeend', itemHTML);
            });
            cartTotalPrice.textContent = formatPrice(total);
        }
        localStorage.setItem('egeo_cart', JSON.stringify(cart));
    }

    function showToast(message) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<span>✓</span> ${message}`;

        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    function toggleCart() {
        cartSidebar.classList.toggle('open');
        cartOverlay.classList.toggle('active');
    }

    if (floatingCartBtn) floatingCartBtn.addEventListener('click', toggleCart);
    if (closeCartBtn) closeCartBtn.addEventListener('click', toggleCart);
    if (cartOverlay) cartOverlay.addEventListener('click', toggleCart);

    let currentProductsMap = {}; // Helper for modal

    const domProductsGrid = document.getElementById('products-grid');
    if (domProductsGrid) {
        domProductsGrid.addEventListener('click', (e) => {
            // Check Add to Cart
            const btn = e.target.closest('.add-to-cart-btn');
            if (btn) {
                const name = btn.dataset.name;
                const price = parseInt(btn.dataset.price);

                const existingItem = cart.find(item => item.name === name);
                if (existingItem) {
                    existingItem.quantity += 1;
                } else {
                    cart.push({ name, price, quantity: 1 });
                }

                updateCartUI();
                showToast(`${name} añadido a tu carrito`);
                
                // If added from modal, update sidebar directly and close modal
                if (e.target.id === 'modal-add-btn') {
                    closeModal();
                    if (!cartSidebar.classList.contains('open')) toggleCart();
                } else {
                    floatingCartBtn.style.transform = 'scale(1.2)';
                    setTimeout(() => floatingCartBtn.style.transform = 'scale(1)', 200);
                }
                return;
            }

            // Check Modal Opener
            const imgWrapper = e.target.closest('.img-wrapper');
            if (imgWrapper) {
                const id = imgWrapper.dataset.id;
                const dataObj = currentProductsMap[id];
                if (dataObj) openModal(dataObj);
            }
        });
    }

    // Modal Operations
    const productModal = document.getElementById('product-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalImg = document.getElementById('modal-img');
    const modalTitle = document.getElementById('modal-title');
    const modalPrices = document.getElementById('modal-prices');
    const modalDesc = document.getElementById('modal-desc');
    const modalBadge = document.getElementById('modal-badge-container');
    const modalAddBtn = document.getElementById('modal-add-btn');

    function openModal(dataObj) {
        if (!productModal) return;
        modalTitle.textContent = dataObj.name;
        modalImg.src = dataObj.image;
        modalDesc.textContent = dataObj.description || "Este producto no tiene detalles adicionales registrados.";
        
        let priceHTML = `<span class="new-price">${formatPrice(dataObj.price)}</span>`;
        if (dataObj.oldPrice && dataObj.oldPrice !== 'null') {
            priceHTML = `<span class="old-price">${formatPrice(dataObj.oldPrice)}</span>` + priceHTML;
        }
        modalPrices.innerHTML = priceHTML;

        modalBadge.innerHTML = '';
        if (dataObj.badge && dataObj.badge !== 'null') {
            modalBadge.innerHTML = `<div class="product-badge ${(dataObj.badge.toLowerCase().includes('super') ? 'highlight-badge' : '')}" style="position:relative; display:inline-block; margin-bottom:10px; top:0; right:0;">${dataObj.badge}</div>`;
        } else if (dataObj.isOutOfStock) {
            modalBadge.innerHTML = `<div class="product-badge" style="position:relative; display:inline-block; margin-bottom:10px; top:0; right:0; background:#555">Agotado</div>`;
        }

        modalAddBtn.dataset.name = dataObj.name;
        modalAddBtn.dataset.price = dataObj.price;
        
        if (dataObj.isOutOfStock) {
            modalAddBtn.disabled = true;
            modalAddBtn.textContent = "Agotado";
        } else {
            modalAddBtn.disabled = false;
            modalAddBtn.textContent = "Añadir al Carrito";
        }

        productModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        if (!productModal) return;
        productModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (productModal) productModal.addEventListener('click', (e) => {
        if (e.target === productModal) closeModal();
    });

    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('qty-btn')) {
                const index = e.target.dataset.index;
                const action = e.target.dataset.action;
                
                if (action === 'plus') {
                    cart[index].quantity += 1;
                } else if (action === 'minus') {
                    if (cart[index].quantity > 1) {
                        cart[index].quantity -= 1;
                    } else {
                        cart.splice(index, 1);
                    }
                }
                updateCartUI();
            } else if (e.target.classList.contains('remove-item-btn')) {
                const index = e.target.dataset.index;
                cart.splice(index, 1);
                updateCartUI();
            }
        });
    }

    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
            if (cart.length === 0) return;

            let total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            
            let message = "*Hola EGEO Suministros*, me gustaría cotizar el siguiente pedido:\n\n";
            cart.forEach(item => {
                message += `🛒 *${item.name}* (x${item.quantity}) - ${formatPrice(item.price * item.quantity)}\n`;
            });
            message += `\n💰 *Total estimado: ${formatPrice(total)}*\n\nPor favor, confirmarme disponibilidad y tiempos de entrega.`;

            const orderMessageInput = document.getElementById('message');
            if (orderMessageInput) {
                orderMessageInput.value = message;
                
                toggleCart();
                const contactoSection = document.getElementById('contacto');
                if (contactoSection) {
                    contactoSection.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    }

    const clearCartBtn = document.getElementById('clear-cart-btn');
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', () => {
            if (confirm("¿Estás seguro de vaciar todo tu pedido?")) {
                cart = [];
                updateCartUI();
                showToast("Carrito vaciado");
            }
        });
    }

    // 6. Firebase Products Fetch
    async function initFirebaseProducts() {
        if (typeof db === 'undefined' || !db) return; // Fallback HTML estático
        
        try {
            const snapshot = await db.collection('products').orderBy('createdAt', 'desc').get();
            if (snapshot.empty) return; // Si no hay docs, mantenemos las de prueba
            
            if (domProductsGrid) {
                domProductsGrid.innerHTML = ''; // Limpiar cards de prueba

                snapshot.forEach(doc => {
                    const data = doc.data();
                    
                    let badgeHTML = '';
                    if (data.badge) {
                        badgeHTML = `<div class="product-badge ${(data.badge.toLowerCase().includes('super') ? 'highlight-badge' : '')}">${data.badge}</div>`;
                    } else if (data.isOutOfStock) {
                        badgeHTML = `<div class="product-badge" style="background:#555">Agotado</div>`;
                    }

                    let priceHTML = `<span class="new-price">$${new Intl.NumberFormat('es-CO').format(data.price)}</span>`;
                    if (data.oldPrice) {
                        priceHTML = `
                            <span class="old-price">$${new Intl.NumberFormat('es-CO').format(data.oldPrice)}</span>
                            ${priceHTML}
                        `;
                    }

                    const cardHTML = `
                    <article class="product-card ${data.isOutOfStock ? 'out-of-stock' : ''}" data-category="${data.category || 'General'}">
                        ${badgeHTML}
                        <div class="img-wrapper" style="cursor:pointer;" data-id="${doc.id}">
                            <img src="${data.image}" alt="${data.name}" loading="lazy" style="${data.isOutOfStock ? 'filter: grayscale(1); opacity:0.6;' : ''}">
                        </div>
                        <div class="card-content">
                            <h3>${data.name}</h3>
                            <div class="price-container">
                                ${priceHTML}
                            </div>
                            <button class="btn btn-outline btn-block add-to-cart-btn" 
                                data-name="${data.name}" 
                                data-price="${data.price}" 
                                ${data.isOutOfStock ? 'disabled' : ''}>
                                ${data.isOutOfStock ? 'Agotado' : 'Añadir al carrito'}
                            </button>
                        </div>
                    </article>
                    `;
                    domProductsGrid.insertAdjacentHTML('beforeend', cardHTML);
                    currentProductsMap[doc.id] = data; // Register for modal
                });
            }
        } catch (err) {
            console.log("No se pudo cargar Firebase, usando vista estática:", err.message);
        }
    }

    initFirebaseProducts();
    updateCartUI(); // Cargar estado inicial del carrito
});
