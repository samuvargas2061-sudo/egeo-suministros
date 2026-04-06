// admin.js
document.addEventListener('DOMContentLoaded', () => {
    if (!auth || !db) {
        document.getElementById('login-error').innerHTML = `
            <strong>Atención:</strong> Firebase no está configurado.<br>
            Abre <code>firebase-config.js</code> y pega tus credenciales.
        `;
        return;
    }

    const loginSection = document.getElementById('login-section');
    const dashboardSection = document.getElementById('dashboard-section');
    const logoutBtn = document.getElementById('logout-btn');

    // Mantiene el estado de autenticación
    auth.onAuthStateChanged(user => {
        if (user) {
            // Usuario logueado
            loginSection.style.display = 'none';
            dashboardSection.style.display = 'block';
            logoutBtn.style.display = 'inline-block';
            loadProducts();
        } else {
            // Usuario no logueado
            loginSection.style.display = 'block';
            dashboardSection.style.display = 'none';
            logoutBtn.style.display = 'none';
        }
    });

    // Formulario de Inicio de Sesión
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errDiv = document.getElementById('login-error');
        errDiv.textContent = "Iniciando sesión...";

        try {
            await auth.signInWithEmailAndPassword(email, password);
        } catch (err) {
            errDiv.textContent = "Error: Credenciales inválidas o acceso denegado.";
            console.error(err);
        }
    });

    // Recuperar Contraseña
    const forgotPasswordLink = document.getElementById('forgot-password');
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const errDiv = document.getElementById('login-error');
            
            if (!email) {
                errDiv.innerHTML = "<strong>Aviso:</strong> Por favor escribe tu correo arriba y presiona este botón de nuevo.";
                return;
            }
            errDiv.textContent = "Enviando correo...";
            try {
                await auth.sendPasswordResetEmail(email);
                alert("¡Correo de recuperación enviado a " + email + "! Revisa tu bandeja de entrada o spam.");
                errDiv.textContent = "";
            } catch (err) {
                errDiv.textContent = "No se pudo enviar el correo. Verifica que sí estés registrado.";
            }
        });
    }

    // Botón de Cerrar Sesión
    logoutBtn.addEventListener('click', () => {
        auth.signOut();
    });

    let editingProductId = null; // Controla si estamos en modo edición

    function cancelEdit() {
        editingProductId = null;
        document.getElementById('add-product-form').reset();
        document.getElementById('form-title').textContent = "Gestión de Producto";
        document.getElementById('submit-product-btn').textContent = "Registrar Producto";
        const cancelBtn = document.getElementById('cancel-edit-btn');
        if(cancelBtn) cancelBtn.style.display = "none";
    }

    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    if (cancelEditBtn) cancelEditBtn.addEventListener('click', cancelEdit);

    // Añadir o Actualizar Producto
    document.getElementById('add-product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('submit-product-btn');
        const originalText = btn.textContent;
        btn.textContent = "Guardando...";
        btn.disabled = true;

        const product = {
            name: document.getElementById('prod-name').value,
            price: Number(document.getElementById('prod-price').value),
            oldPrice: Number(document.getElementById('prod-old-price').value) || null,
            image: document.getElementById('prod-image').value,
            badge: document.getElementById('prod-badge').value || null,
            category: document.getElementById('prod-category').value || 'General',
            description: document.getElementById('prod-desc').value || ''
        };

        try {
            if (editingProductId) {
                await db.collection('products').doc(editingProductId).update(product);
                alert("Producto actualizado con éxito.");
                cancelEdit();
            } else {
                product.isOutOfStock = false;
                product.createdAt = firebase.firestore.FieldValue.serverTimestamp();
                await db.collection('products').add(product);
                e.target.reset();
            }
            loadProducts();
        } catch (err) {
            alert("Error al guardar producto: " + err.message);
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });

    // Cargar y mostrar productos desde Firestore
    async function loadProducts() {
        const tbody = document.getElementById('products-tbody');
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Cargando inventario...</td></tr>';
        
        try {
            const snapshot = await db.collection('products').orderBy('createdAt', 'desc').get();
            tbody.innerHTML = '';
            
            if (snapshot.empty) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay productos registrados. ¡Añade el primero!</td></tr>';
                return;
            }

            snapshot.forEach(doc => {
                const data = doc.data();
                const id = doc.id;
                
                const statusBadge = data.isOutOfStock 
                    ? '<span class="status-badge status-soldout">Agotado</span>'
                    : '<span class="status-badge status-active">Disponible</span>';

                const formattedPrice = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(data.price);

                tbody.innerHTML += `
                    <tr>
                        <td><img src="${data.image}" class="img-preview" alt="${data.name}"></td>
                        <td><strong>${data.name}</strong></td>
                        <td>${formattedPrice}</td>
                        <td>${statusBadge}</td>
                        <td style="display:flex; gap: 5px; align-items:center;">
                            <button class="btn btn-outline" style="color:#003366;border-color:#003366;padding:6px 10px;font-size:0.8rem;" onclick="editProduct('${id}')">✏️ Editar</button>
                            <button class="btn ${data.isOutOfStock ? 'btn-primary' : 'btn-warning'}" style="padding:6px 10px;font-size:0.8rem;" onclick="toggleStock('${id}', ${data.isOutOfStock})">
                                ${data.isOutOfStock ? 'Disponible' : 'Agotar'}
                            </button>
                            <button class="btn btn-danger" style="padding:6px 10px;font-size:0.8rem;" onclick="deleteProduct('${id}')">🗑️</button>
                        </td>
                    </tr>
                `;
            });
        } catch (err) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center error-msg">Error cargando inventario. Revisa tu Firebase.</td></tr>';
            console.error("Error cargando Firebase:", err);
        }
    }

    // Métodos globales para usar en lo botones HTML inyectados
    window.toggleStock = async (id, currentState) => {
        try {
            await db.collection('products').doc(id).update({
                isOutOfStock: !currentState
            });
            loadProducts(); // Refrescar lista visual
        } catch (err) {
            alert("Error actualizando stock.");
            console.error(err);
        }
    }

    window.deleteProduct = async (id) => {
        if(confirm("¿Estás seguro de eliminar este producto PERMANENTEMENTE?")) {
            try {
                await db.collection('products').doc(id).delete();
                loadProducts(); // Refrescar lista visual
            } catch (err) {
                alert("Error eliminando producto.");
                console.error(err);
            }
        }
    }

    // INYECCION DE SEMILLAS DE PRUEBA
    const injectBtn = document.getElementById('inject-seed-data');
    if (injectBtn) {
        injectBtn.addEventListener('click', async () => {
            const seedData = [
                { name: "Placa 0.60", oldPrice: 4000, price: 3800, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Placa+0.60" },
                { name: "Placa 0.40", oldPrice: 3000, price: 2800, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Placa+0.40" },
                { name: "Eyectores", oldPrice: 22000, price: 20900, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Eyectores" },
                { name: "Papel crepado para esterilizar", oldPrice: 105000, price: 99700, badge: "Super Dto", image: "https://placehold.co/400x300/003366/FFFFFF?text=Papel+Crepado" },
                { name: "Banda matrices 0.05 x 5m", oldPrice: 16500, price: 15600, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Banda+Matrices" },
                { name: "Película periapical", oldPrice: 298000, price: 283100, badge: "Super Dto", image: "https://placehold.co/400x300/003366/FFFFFF?text=Pelicula+Periapical" },
                { name: "Tiras abrasivas de poliéster", oldPrice: 29500, price: 28000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Tiras+Abrasivas" },
                { name: "Newcaína 2%", oldPrice: 78000, price: 74100, badge: "Super Dto", image: "https://placehold.co/400x300/003366/FFFFFF?text=Newcaina+2%25" },
                { name: "Agujas dentales largas y cortas", oldPrice: 28000, price: 26600, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Agujas+Dentales" },
                { name: "Guantes látex", oldPrice: 18000, price: 16000, badge: "Super Dto", image: "https://placehold.co/400x300/003366/FFFFFF?text=Guantes+Latex" },
                { name: "Guantes de nitrilo", oldPrice: 21000, price: 20000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Guantes+Nitrilo" },
                { name: "Caja tapabocas x50", oldPrice: 12000, price: 11000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Tapabocas+x50" },
                { name: "Glutacides 1 litro", oldPrice: 18000, price: 17000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Glutacides+1L" },
                { name: "Glutacides galón", oldPrice: 39000, price: 37000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Glutacides+Galon" },
                { name: "Placa 0.80", oldPrice: 5000, price: 4500, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Placa+0.80" },
                { name: "Baberos x 12 und", oldPrice: 7200, price: 6800, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Baberos+x12" },
                { name: "Gorro oruga desechable", oldPrice: 18000, price: 17000, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Gorro+Oruga" },
                { name: "Pasta profiláctica", oldPrice: 13000, price: 12500, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Pasta+Profilactica" },
                { name: "Zonident 120 ml", oldPrice: 6000, price: 5500, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Zonident+120ml" },
                { name: "Detergente multienzimático", oldPrice: 26000, price: 24700, badge: "-5%", image: "https://placehold.co/400x300/003366/FFFFFF?text=Detergente" }
            ];

            injectBtn.disabled = true;
            injectBtn.textContent = "Inyectando 20 productos...";

            try {
                let batch = db.batch();
                seedData.forEach(item => {
                    const docRef = db.collection('products').doc();
                    batch.set(docRef, {
                        ...item,
                        isOutOfStock: false,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                });
                
                await batch.commit();
                alert("¡Éxito! 20 productos añadidos a tu base de datos.");
                document.getElementById('seed-card').style.display = 'none';
                loadProducts();
            } catch(e) {
                console.error(e);
                alert("Ocurrió un error.");
                injectBtn.disabled = false;
                injectBtn.textContent = "Reintentar Inyección";
            }
        });
    }

    // Editar Producto GLOBAL
    window.editProduct = async (id) => {
        try {
            const doc = await db.collection('products').doc(id).get();
            if (!doc.exists) return;
            const data = doc.data();

            editingProductId = id;
            document.getElementById('prod-name').value = data.name || "";
            document.getElementById('prod-price').value = data.price || "";
            document.getElementById('prod-old-price').value = data.oldPrice || "";
            document.getElementById('prod-image').value = data.image || "";
            document.getElementById('prod-badge').value = data.badge || "";
            document.getElementById('prod-category').value = data.category || "General";
            document.getElementById('prod-desc').value = data.description || "";

            document.getElementById('form-title').textContent = "Editando: " + data.name;
            document.getElementById('submit-product-btn').textContent = "Grabar Cambios";
            
            const cancelBtn = document.getElementById('cancel-edit-btn');
            if(cancelBtn) cancelBtn.style.display = "inline-block";
            
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch(e) {
            console.error("Error cargando el producto a editar", e);
        }
    };
});
