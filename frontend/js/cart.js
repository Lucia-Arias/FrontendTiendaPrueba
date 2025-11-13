// Carrito de compras
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Agregar item al carrito
function addItemToCart(variant, quantity) {
    const existingItem = cart.find(item => item.variantId === variant.id);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            variantId: variant.id,
            productId: variant.producto_id,
            productName: variant.producto_nombre,
            color: variant.color,
            talle: variant.talle,
            price: variant.precio_final,
            quantity: quantity,
            image: variant.imagen_principal
        });
    }
    
    saveCart();
    updateCartCount();
}

// Mostrar carrito
function showCart() {
    showSection('carrito');
    displayCartItems();
}

function displayCartItems() {
    const cartItems = document.getElementById('cart-items');
    const cartEmpty = document.getElementById('cart-empty');
    const cartSummary = document.getElementById('cart-summary');
    
    if (cart.length === 0) {
        cartItems.classList.add('hidden');
        cartEmpty.classList.remove('hidden');
        cartSummary.classList.add('hidden');
        return;
    }
    
    cartItems.classList.remove('hidden');
    cartEmpty.classList.add('hidden');
    cartSummary.classList.remove('hidden');
    
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="flex items-center space-x-4">
                <img src="${item.image || 'https://via.placeholder.com/80x80'}" 
                     alt="${item.productName}" 
                     class="w-20 h-20 object-cover rounded-lg">
                <div class="flex-1">
                    <h4 class="font-semibold">${item.productName}</h4>
                    <p class="text-gray-600 text-sm">Color: ${item.color} | Talle: ${item.talle}</p>
                    <p class="text-lg font-bold text-green-600">$${item.price.toLocaleString()}</p>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick="updateCartQuantity(${item.variantId}, ${item.quantity - 1})" 
                            class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">-</button>
                    <span class="w-12 text-center">${item.quantity}</span>
                    <button onclick="updateCartQuantity(${item.variantId}, ${item.quantity + 1})" 
                            class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">+</button>
                </div>
                <button onclick="removeFromCart(${item.variantId})" 
                        class="text-red-500 hover:text-red-700 ml-4">
                    🗑️
                </button>
            </div>
        </div>
    `).join('');
    
    updateCartTotal();
}

// Actualizar cantidad en carrito
function updateCartQuantity(variantId, newQuantity) {
    if (newQuantity < 1) {
        removeFromCart(variantId);
        return;
    }
    
    const item = cart.find(item => item.variantId === variantId);
    if (item) {
        item.quantity = newQuantity;
        saveCart();
        displayCartItems();
        updateCartCount();
    }
}

// Remover item del carrito
function removeFromCart(variantId) {
    cart = cart.filter(item => item.variantId !== variantId);
    saveCart();
    displayCartItems();
    updateCartCount();
}

// Actualizar total del carrito
function updateCartTotal() {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-total').textContent = `$${total.toLocaleString()}`;
}

// Actualizar contador del carrito
function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').textContent = totalItems;
}

// Guardar carrito en localStorage
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Checkout
function showCheckout() {
    showSection('checkout');
    displayCheckoutSummary();
}

function displayCheckoutSummary() {
    const summary = document.getElementById('checkout-summary');
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    summary.innerHTML = `
        <h4 class="font-semibold mb-3">Resumen del Pedido</h4>
        ${cart.map(item => `
            <div class="flex justify-between items-center mb-2">
                <span>${item.productName} - ${item.color} ${item.talle} ×${item.quantity}</span>
                <span>$${(item.price * item.quantity).toLocaleString()}</span>
            </div>
        `).join('')}
        <div class="border-t pt-2 mt-2">
            <div class="flex justify-between items-center font-bold">
                <span>Total:</span>
                <span>$${total.toLocaleString()}</span>
            </div>
        </div>
    `;
}

// Enviar pedido
document.getElementById('checkout-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    if (cart.length === 0) {
        showError('El carrito está vacío');
        return;
    }
    
    const formData = new FormData(this);
    const pedidoData = {
        cliente_nombre: formData.get('cliente_nombre'),
        cliente_telefono: formData.get('cliente_telefono'),
        cliente_email: formData.get('cliente_email'),
        metodo_entrega: formData.get('metodo_entrega'),
        notas: formData.get('notas'),
        items: cart.map(item => ({
            variante_id: item.variantId,
            cantidad: item.quantity
        }))
    };
    
    try {
        const response = await fetch(`${API_URL}/pedidos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(pedidoData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Pedido exitoso
            cart = [];
            saveCart();
            updateCartCount();
            
            showSuccess(`Pedido creado exitosamente! Número de pedido: #${result.pedido_id}`);
            showSection('inicio');
            
            // Resetear formulario
            this.reset();
        } else {
            showError(result.error || 'Error al crear el pedido');
        }
        
    } catch (error) {
        console.error('Error creando pedido:', error);
        showError('Error de conexión al crear el pedido');
    }
});