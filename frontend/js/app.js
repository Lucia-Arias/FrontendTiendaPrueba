// Configuración
const API_URL = 'https://tu-api.render.com/api'; // Cambiar por tu URL de Render

// Estado global
let currentProducts = [];
let currentPage = 1;
let totalPages = 1;
let selectedProduct = null;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    loadCategories();
    updateCartCount();
    setupNavigation();
});

// Navegación
function setupNavigation() {
    const links = document.querySelectorAll('nav a, a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            showSection(targetId);
        });
    });
}

function showSection(sectionId) {
    // Ocultar todas las secciones
    document.querySelectorAll('main > section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Mostrar la sección seleccionada
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }
    
    // Cargar datos específicos de la sección
    switch(sectionId) {
        case 'productos':
            loadProducts();
            break;
        case 'carrito':
            showCart();
            break;
        case 'admin':
            // Mostrar login por defecto
            break;
    }
}

// Cargar productos
async function loadProducts(page = 1) {
    try {
        const categoria = document.getElementById('categoria-filter').value;
        const search = document.getElementById('search-filter').value;
        
        let url = `${API_URL}/productos?page=${page}&per_page=12`;
        if (categoria) url += `&categoria=${categoria}`;
        
        const response = await fetch(url);
        const data = await response.json();
        
        currentProducts = data.productos;
        currentPage = data.current_page;
        totalPages = data.pages;
        
        displayProducts(currentProducts);
        displayPagination();
        
    } catch (error) {
        console.error('Error cargando productos:', error);
        showError('Error al cargar los productos');
    }
}

// Mostrar productos en grid
function displayProducts(products) {
    const grid = document.getElementById('productos-grid');
    
    if (products.length === 0) {
        grid.innerHTML = '<p class="text-center col-span-full text-gray-500 py-8">No se encontraron productos</p>';
        return;
    }
    
    grid.innerHTML = products.map(product => `
        <div class="product-card bg-white rounded-lg shadow-sm overflow-hidden">
            <img src="${product.imagenes && product.imagenes[0] ? product.imagenes[0].url : 'https://via.placeholder.com/300x300'}" 
                 alt="${product.nombre}" 
                 class="w-full h-48 object-cover cursor-pointer"
                 onclick="showProductDetails(${product.id})">
            <div class="p-4">
                <h3 class="font-semibold text-lg mb-2">${product.nombre}</h3>
                <p class="text-gray-600 text-sm mb-3 line-clamp-2">${product.descripcion}</p>
                <div class="flex justify-between items-center">
                    <span class="text-2xl font-bold text-green-600">$${product.precio_min?.toLocaleString() || product.precio_base.toLocaleString()}</span>
                    <button onclick="showProductDetails(${product.id})" 
                            class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
                        Ver Detalles
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Paginación
function displayPagination() {
    const pagination = document.getElementById('pagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Botón anterior
    if (currentPage > 1) {
        paginationHTML += `<button onclick="loadProducts(${currentPage - 1})" class="px-4 py-2 border rounded-lg hover:bg-gray-50">Anterior</button>`;
    }
    
    // Páginas
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            paginationHTML += `<span class="px-4 py-2 bg-blue-500 text-white rounded-lg">${i}</span>`;
        } else {
            paginationHTML += `<button onclick="loadProducts(${i})" class="px-4 py-2 border rounded-lg hover:bg-gray-50">${i}</button>`;
        }
    }
    
    // Botón siguiente
    if (currentPage < totalPages) {
        paginationHTML += `<button onclick="loadProducts(${currentPage + 1})" class="px-4 py-2 border rounded-lg hover:bg-gray-50">Siguiente</button>`;
    }
    
    pagination.innerHTML = paginationHTML;
}

// Cargar categorías
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categorias`);
        const categorias = await response.json();
        
        const filter = document.getElementById('categoria-filter');
        filter.innerHTML = '<option value="">Todas las categorías</option>' +
            categorias.map(cat => `<option value="${cat}">${cat}</option>`).join('');
            
        filter.addEventListener('change', () => loadProducts(1));
        
    } catch (error) {
        console.error('Error cargando categorías:', error);
    }
}

// Buscar productos
document.getElementById('search-filter').addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    
    if (searchTerm === '') {
        displayProducts(currentProducts);
        return;
    }
    
    const filtered = currentProducts.filter(product => 
        product.nombre.toLowerCase().includes(searchTerm) ||
        product.descripcion.toLowerCase().includes(searchTerm)
    );
    
    displayProducts(filtered);
});

// Mostrar detalles del producto
async function showProductDetails(productId) {
    try {
        const response = await fetch(`${API_URL}/productos/${productId}`);
        const product = await response.json();
        
        selectedProduct = product;
        
        document.getElementById('modal-title').textContent = product.nombre;
        document.getElementById('modal-content').innerHTML = createProductModalContent(product);
        document.getElementById('product-modal').classList.remove('hidden');
        
    } catch (error) {
        console.error('Error cargando detalles del producto:', error);
        showError('Error al cargar los detalles del producto');
    }
}

function createProductModalContent(product) {
    const mainImage = product.imagenes && product.imagenes[0] ? product.imagenes[0].url : 'https://via.placeholder.com/500x500';
    
    return `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <!-- Galería de imágenes -->
            <div class="image-gallery">
                <div class="thumbnail-container">
                    ${product.imagenes ? product.imagenes.map((img, index) => `
                        <img src="${img.url}" 
                             alt="${img.alt_text || product.nombre}"
                             class="thumbnail ${index === 0 ? 'active' : ''}"
                             onclick="changeMainImage('${img.url}', this)">
                    `).join('') : ''}
                </div>
                <div class="main-image-container">
                    <img src="${mainImage}" alt="${product.nombre}" class="main-image" id="main-product-image">
                </div>
            </div>
            
            <!-- Información del producto -->
            <div>
                <p class="text-gray-600 mb-4">${product.descripcion_larga || product.descripcion}</p>
                
                <div class="text-3xl font-bold text-green-600 mb-6">
                    $${product.precio_base.toLocaleString()}
                </div>
                
                <!-- Selector de variantes -->
                <div id="variant-selector">
                    ${createVariantSelector(product.variantes)}
                </div>
                
                <!-- Selector de cantidad -->
                <div class="flex items-center space-x-4 mb-6">
                    <span class="font-medium">Cantidad:</span>
                    <div class="flex items-center space-x-2">
                        <button onclick="decreaseQuantity()" class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">-</button>
                        <span id="product-quantity" class="w-12 text-center">1</span>
                        <button onclick="increaseQuantity()" class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">+</button>
                    </div>
                </div>
                
                <!-- Botones de acción -->
                <div class="space-y-3">
                    <button onclick="addToCart()" class="w-full bg-blue-500 text-white py-3 rounded-lg hover:bg-blue-600 transition-colors">
                        Agregar al Carrito
                    </button>
                    <button onclick="buyNow()" class="w-full bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition-colors">
                        Comprar Ahora
                    </button>
                </div>
                
                <!-- Información adicional -->
                <div class="mt-6 space-y-2 text-sm text-gray-600">
                    <div class="flex items-center">
                        <span class="mr-2">🛡️</span>
                        <span>Garantía de 30 días</span>
                    </div>
                    <div class="flex items-center">
                        <span class="mr-2">🚚</span>
                        <span>Envío gratis en compras mayores a $10,000</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function createVariantSelector(variantes) {
    if (!variantes || variantes.length === 0) {
        return '<p class="text-gray-500">No hay variantes disponibles</p>';
    }
    
    // Agrupar por color
    const colors = [...new Set(variantes.map(v => v.color))];
    const talles = [...new Set(variantes.map(v => v.talle))];
    
    return `
        <div class="mb-4">
            <label class="block font-medium mb-2">Color:</label>
            <div class="variant-selector" id="color-selector">
                ${colors.map(color => `
                    <div class="color-option" 
                         style="background-color: ${getColorValue(color)}"
                         onclick="selectColor('${color}')"
                         data-color="${color}">
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div class="mb-4">
            <label class="block font-medium mb-2">Talle:</label>
            <div class="variant-selector" id="size-selector">
                ${talles.map(talle => `
                    <div class="size-option disabled" 
                         data-talle="${talle}"
                         onclick="selectSize('${talle}')">
                        ${talle}
                    </div>
                `).join('')}
            </div>
        </div>
        
        <div id="stock-info" class="text-sm text-gray-600 mb-4"></div>
    `;
}

function getColorValue(color) {
    const colorMap = {
        'rojo': '#ef4444',
        'azul': '#3b82f6',
        'verde': '#10b981',
        'negro': '#000000',
        'blanco': '#ffffff',
        'amarillo': '#f59e0b',
        'rosa': '#ec4899',
        'morado': '#8b5cf6',
        'gris': '#6b7280'
    };
    
    return colorMap[color.toLowerCase()] || '#6b7280';
}

// Funciones de la galería
function changeMainImage(src, element) {
    document.getElementById('main-product-image').src = src;
    
    // Remover clase active de todas las miniaturas
    document.querySelectorAll('.thumbnail').forEach(thumb => {
        thumb.classList.remove('active');
    });
    
    // Agregar clase active a la miniatura clickeada
    element.classList.add('active');
}

// Funciones de variantes
let selectedColor = null;
let selectedSize = null;
let selectedVariant = null;

function selectColor(color) {
    selectedColor = color;
    
    // Actualizar UI de colores
    document.querySelectorAll('.color-option').forEach(option => {
        option.classList.toggle('selected', option.dataset.color === color);
    });
    
    // Habilitar talles disponibles para este color
    updateAvailableSizes();
}

function selectSize(talle) {
    const sizeOption = document.querySelector(`.size-option[data-talle="${talle}"]`);
    
    if (sizeOption.classList.contains('disabled')) {
        return;
    }
    
    selectedSize = talle;
    
    // Actualizar UI de talles
    document.querySelectorAll('.size-option').forEach(option => {
        option.classList.toggle('selected', option.dataset.talle === talle);
    });
    
    // Encontrar la variante seleccionada
    selectedVariant = selectedProduct.variantes.find(v => 
        v.color === selectedColor && v.talle === selectedSize
    );
    
    updateStockInfo();
}

function updateAvailableSizes() {
    if (!selectedColor) return;
    
    const availableSizes = selectedProduct.variantes
        .filter(v => v.color === selectedColor && v.stock > 0)
        .map(v => v.talle);
    
    document.querySelectorAll('.size-option').forEach(option => {
        const talle = option.dataset.talle;
        const isAvailable = availableSizes.includes(talle);
        
        option.classList.toggle('disabled', !isAvailable);
        option.classList.toggle('selected', false);
    });
    
    selectedSize = null;
    selectedVariant = null;
    updateStockInfo();
}

function updateStockInfo() {
    const stockInfo = document.getElementById('stock-info');
    
    if (selectedVariant) {
        stockInfo.innerHTML = `
            <span class="${selectedVariant.stock > 0 ? 'text-green-600' : 'text-red-600'}">
                ${selectedVariant.stock > 0 ? `Stock disponible: ${selectedVariant.stock} unidades` : 'Sin stock'}
            </span>
        `;
    } else {
        stockInfo.innerHTML = '<span class="text-gray-500">Selecciona color y talle</span>';
    }
}

// Funciones de cantidad
function increaseQuantity() {
    const quantityElement = document.getElementById('product-quantity');
    let quantity = parseInt(quantityElement.textContent);
    
    if (selectedVariant && quantity < selectedVariant.stock) {
        quantity++;
        quantityElement.textContent = quantity;
    }
}

function decreaseQuantity() {
    const quantityElement = document.getElementById('product-quantity');
    let quantity = parseInt(quantityElement.textContent);
    
    if (quantity > 1) {
        quantity--;
        quantityElement.textContent = quantity;
    }
}

// Funciones del carrito
function addToCart() {
    if (!selectedVariant) {
        showError('Por favor selecciona color y talle');
        return;
    }
    
    const quantity = parseInt(document.getElementById('product-quantity').textContent);
    
    if (quantity > selectedVariant.stock) {
        showError('No hay suficiente stock disponible');
        return;
    }
    
    addItemToCart(selectedVariant, quantity);
    showSuccess('Producto agregado al carrito');
    closeProductModal();
}

function buyNow() {
    addToCart();
    showSection('carrito');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.add('hidden');
    selectedColor = null;
    selectedSize = null;
    selectedVariant = null;
}

// Utilidades
function showError(message) {
    alert('Error: ' + message);
}

function showSuccess(message) {
    alert('Éxito: ' + message);
}

// Inicializar filtro de búsqueda
document.getElementById('search-filter').addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    
    if (searchTerm === '') {
        displayProducts(currentProducts);
        return;
    }
    
    const filtered = currentProducts.filter(product => 
        product.nombre.toLowerCase().includes(searchTerm) ||
        product.descripcion.toLowerCase().includes(searchTerm)
    );
    
    displayProducts(filtered);
});