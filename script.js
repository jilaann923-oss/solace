// ====== SOLACE SHOP SCRIPT ======

document.addEventListener('DOMContentLoaded', function() {
    console.log('Solace shop script loaded');
    
    // Initialize everything
    initSizeSelection();
    initAddToCart();
    initCart();
    initMobileMenu();
    updateCartCount();
    fixProductsWithoutSizes(); // Fix for produkter uden størrelser
    
    // Initialize filter functionality for shop page
    initProductFiltering();
    
    // Initialize product modal if elements exist
    const productModal = document.getElementById('productModal');
    if (productModal) {
        initProductModal();
    }
    
    // Initialize newsletter form
    initNewsletterForm();
});

// ====== 1. SIZE SELECTION ======

function initSizeSelection() {
    console.log('Initializing size selection...');
    
    const productCards = document.querySelectorAll('.product-card, .product-card.detailed');
    console.log('Found', productCards.length, 'product cards');
    
    productCards.forEach((card, index) => {
        const sizes = card.querySelectorAll('.size');
        const addToCartBtn = card.querySelector('.add-to-cart');
        
        if (!addToCartBtn) return;
        
        // Gem original knaptekst
        if (!addToCartBtn.getAttribute('data-original-text')) {
            addToCartBtn.setAttribute('data-original-text', addToCartBtn.textContent);
        }
        
        // === NY KODE: For produkter uden størrelser (f.eks. træningsbænk) ===
        if (sizes.length === 0) {
            console.log('Product has no sizes, enabling button');
            addToCartBtn.disabled = false;
            addToCartBtn.classList.remove('btn-disabled');
            
            // Sæt knaptekst til at matche produkter med størrelser
            const originalText = addToCartBtn.getAttribute('data-original-text');
            if (originalText && originalText.includes('Vælg')) {
                addToCartBtn.textContent = 'Tilføj til kurv';
            }
            
            // Sæt data-attributter korrekt
            const baseName = addToCartBtn.getAttribute('data-base-name') || 
                           addToCartBtn.getAttribute('data-name') || 
                           'Produkt';
            const price = addToCartBtn.getAttribute('data-price') || '0';
            const image = addToCartBtn.getAttribute('data-image') || '';
            
            addToCartBtn.setAttribute('data-name', baseName);
            addToCartBtn.setAttribute('data-price', price);
            addToCartBtn.setAttribute('data-image', image);
            
            return; // Stop her - ingen størrelsevalg nødvendigt
        }
        
        console.log('Card', index, 'has', sizes.length, 'sizes');
        
        // Funktion til at opdatere knappens tilstand
        function updateAddToCartButton() {
            const selectedSize = card.querySelector('.size.selected');
            if (selectedSize) {
                // Aktivér knappen
                addToCartBtn.disabled = false;
                addToCartBtn.classList.remove('btn-disabled');
                addToCartBtn.textContent = addToCartBtn.getAttribute('data-original-text');
                
                // Opdater pris og variant
                const newPrice = selectedSize.getAttribute('data-price');
                const variant = selectedSize.getAttribute('data-variant') || selectedSize.textContent.trim();
                
                const priceElement = card.querySelector('.product-price');
                if (priceElement && newPrice) {
                    priceElement.textContent = newPrice + ' kr';
                }
                
                const baseName = addToCartBtn.getAttribute('data-base-name') || 
                               addToCartBtn.getAttribute('data-name')?.split(' (')[0] || 
                               'Produkt';
                addToCartBtn.setAttribute('data-name', baseName + ' (' + variant + ')');
                addToCartBtn.setAttribute('data-price', newPrice);
                
            } else {
                // Deaktiver knappen
                addToCartBtn.disabled = true;
                addToCartBtn.classList.add('btn-disabled');
                
                // Set appropriate text based on button's original text
                const originalText = addToCartBtn.getAttribute('data-original-text');
                if (originalText && originalText.includes('Vælg')) {
                    addToCartBtn.textContent = originalText;
                } else {
                    addToCartBtn.textContent = 'Vælg størrelse';
                }
            }
        }
        
        // Tilføj click event til hver størrelse
        sizes.forEach(size => {
            size.addEventListener('click', function() {
                console.log('Size clicked:', this.textContent);
                
                // Fjern selected fra alle størrelser i dette kort
                sizes.forEach(s => s.classList.remove('selected'));
                
                // Tilføj selected til klikket størrelse
                this.classList.add('selected');
                
                // Opdater knappen
                updateAddToCartButton();
            });
        });
        
        // Opdater knappen ved start
        updateAddToCartButton();
        
        // Vælg første størrelse som standard (hvis der ikke allerede er en valgt)
        if (!card.querySelector('.size.selected') && sizes[0]) {
            sizes[0].classList.add('selected');
            updateAddToCartButton();
        }
    });
}

// ====== 2. ADD TO CART ======

function initAddToCart() {
    console.log('Initializing add to cart...');
    
    document.querySelectorAll('.add-to-cart').forEach(button => {
        // Remove any existing event listeners by cloning
        const newButton = button.cloneNode(true);
        button.parentNode.replaceChild(newButton, button);
        
        newButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // Stop event from bubbling up
            
            // Check if button is disabled
            if (this.disabled || this.classList.contains('btn-disabled')) {
                console.log('Button is disabled - cannot add to cart');
                
                // For produkter med størrelser, vis besked
                if (this.textContent.includes('Vælg')) {
                    showNotification('Vælg venligst en størrelse først');
                }
                return;
            }
            
            const name = this.getAttribute('data-name') || 'Produkt';
            const price = parseInt(this.getAttribute('data-price')) || 0;
            const image = this.getAttribute('data-image') || 'images/products/placeholder.jpg';
            
            console.log('Adding to cart:', name, price, image);
            
            // Add to cart
            addToCart(name, price, image);
            
            // Show feedback
            showCartFeedback(this);
        });
    });
}

function showCartFeedback(button) {
    const originalText = button.textContent;
    const originalBgColor = button.style.backgroundColor;
    
    button.textContent = '✓ Tilføjet!';
    button.style.backgroundColor = '#4CAF50';
    button.disabled = true; // Prevent multiple clicks
    
    setTimeout(() => {
        button.textContent = originalText;
        button.style.backgroundColor = originalBgColor;
        button.disabled = false;
    }, 1500);
}

// ====== 3. CART SYSTEM ======

let cart = JSON.parse(localStorage.getItem('solaceCart')) || [];

function addToCart(name, price, image) {
    console.log('addToCart called with:', name, price, image);
    
    // Check if item already exists in cart
    const existingIndex = cart.findIndex(item => item.name === name);
    
    if (existingIndex > -1) {
        // Increase quantity
        cart[existingIndex].quantity += 1;
        console.log('Increased quantity for existing item:', cart[existingIndex]);
    } else {
        // Add new item
        cart.push({
            name: name,
            price: price,
            image: image,
            quantity: 1
        });
        console.log('Added new item to cart:', cart[cart.length - 1]);
    }
    
    // Save to localStorage
    localStorage.setItem('solaceCart', JSON.stringify(cart));
    console.log('Cart saved to localStorage:', cart);
    
    // Update cart display
    updateCartCount();
    updateCartSidebar();
    
    // Show success notification
    showNotification('Produkt tilføjet til kurven');
}

function updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    if (cartCount) {
        const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
        cartCount.textContent = totalItems;
        console.log('Cart count updated:', totalItems);
    }
}

function updateCartSidebar() {
    const cartItems = document.getElementById('cartItems');
    const cartTotalPrice = document.getElementById('cartTotalPrice');
    
    if (!cartItems || !cartTotalPrice) return;
    
    // Clear current items
    cartItems.innerHTML = '';
    
    let total = 0;
    
    // Add each cart item
    cart.forEach((item, index) => {
        total += item.price * item.quantity;
        
        const itemHTML = `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" onerror="this.src='images/products/placeholder.jpg'">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <div class="cart-item-price">${item.price} kr</div>
                    <div class="cart-item-quantity">
                        <button class="quantity-btn" data-index="${index}" data-action="decrease">-</button>
                        <span>${item.quantity}</span>
                        <button class="quantity-btn" data-index="${index}" data-action="increase">+</button>
                    </div>
                </div>
                <button class="cart-item-remove" data-index="${index}">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        cartItems.innerHTML += itemHTML;
    });
    
    // Update total price
    cartTotalPrice.textContent = total + ' kr';
    
    // Add event listeners to new buttons
    setupCartEventListeners();
}

function setupCartEventListeners() {
    // Quantity buttons
    document.querySelectorAll('.quantity-btn').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            const action = this.getAttribute('data-action');
            
            if (action === 'increase') {
                cart[index].quantity += 1;
            } else if (action === 'decrease') {
                if (cart[index].quantity > 1) {
                    cart[index].quantity -= 1;
                } else {
                    cart.splice(index, 1);
                }
            }
            
            localStorage.setItem('solaceCart', JSON.stringify(cart));
            updateCartCount();
            updateCartSidebar();
        });
    });
    
    // Remove buttons
    document.querySelectorAll('.cart-item-remove').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            cart.splice(index, 1);
            
            localStorage.setItem('solaceCart', JSON.stringify(cart));
            updateCartCount();
            updateCartSidebar();
        });
    });
}

function initCart() {
    // Setup cart toggle
    const cartIcon = document.getElementById('cartIcon');
    const cartOverlay = document.getElementById('cartOverlay');
    const cartSidebar = document.getElementById('cartSidebar');
    const cartClose = document.getElementById('cartClose');
    const continueShoppingBtn = document.getElementById('continueShoppingBtn');
    
    if (cartIcon && cartOverlay && cartSidebar) {
        cartIcon.addEventListener('click', function() {
            cartOverlay.classList.add('active');
            cartSidebar.classList.add('active');
            updateCartSidebar();
        });
        
        if (cartClose) {
            cartClose.addEventListener('click', function() {
                cartOverlay.classList.remove('active');
                cartSidebar.classList.remove('active');
            });
        }
        
        if (cartOverlay) {
            cartOverlay.addEventListener('click', function() {
                cartOverlay.classList.remove('active');
                cartSidebar.classList.remove('active');
            });
        }
        
        if (continueShoppingBtn) {
            continueShoppingBtn.addEventListener('click', function() {
                cartOverlay.classList.remove('active');
                cartSidebar.classList.remove('active');
            });
        }
    }
    
    // Checkout button
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function() {
            if (cart.length === 0) {
                showNotification('Din kurv er tom');
                return;
            }
            showNotification('Tak for din ordre! Checkout vil blive implementeret snart.');
        });
    }
}

// ====== 4. MOBILE MENU ======

function initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    
    if (mobileMenuBtn && mobileNav) {
        mobileMenuBtn.addEventListener('click', function() {
            mobileNav.classList.toggle('active');
            this.innerHTML = mobileNav.classList.contains('active') 
                ? '<i class="fas fa-times"></i>' 
                : '<i class="fas fa-bars"></i>';
        });
    }
}

// ====== 5. NEWSLETTER FORM ======

function initNewsletterForm() {
    const newsletterForm = document.getElementById('newsletterForm');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = this.querySelector('input[type="email"]').value;
            
            if (email && email.includes('@')) {
                showNotification('Tak for din tilmelding! Du vil modtage 10% rabat på din første ordre.');
                this.reset();
            } else {
                showNotification('Indtast venligst en gyldig e-mail adresse.');
            }
        });
    }
}

// ====== 6. PRODUCT MODAL FUNCTIONALITY ======

function initProductModal() {
    console.log('Initializing product modal...');
    
    const productModalOverlay = document.getElementById('productModalOverlay');
    const productModal = document.getElementById('productModal');
    const productModalClose = document.getElementById('productModalClose');
    
    if (!productModalOverlay || !productModal) {
        console.log('Product modal elements not found');
        return;
    }

    // Open modal when clicking on "Læs mere"
    document.querySelectorAll('.product-link.read-more').forEach(trigger => {
        trigger.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Read more clicked');
            
            let productCard = this.closest('.product-card');
            if (!productCard) {
                console.error('Product card not found');
                return;
            }
            
            // Get data from the product card
            let imageSrc = productCard.querySelector('.product-img-container img')?.src;
            let subtitle = productCard.querySelector('.product-subtitle')?.textContent || '';
            let title = productCard.querySelector('h3')?.textContent || '';
            let fullDescription = productCard.querySelector('.product-full-description')?.textContent || '';
            let sizesHTML = productCard.querySelector('.product-sizes')?.innerHTML || '';
            let price = productCard.querySelector('.product-price')?.textContent || '';
            let addToCartBtn = productCard.querySelector('.add-to-cart');
            
            if (!addToCartBtn) {
                console.error('Add to cart button not found');
                return;
            }
            
            let baseName = addToCartBtn.getAttribute('data-base-name') || 
                          addToCartBtn.getAttribute('data-name')?.split(' (')[0] || 
                          'Produkt';
            let image = addToCartBtn.getAttribute('data-image') || '';
            let defaultPrice = addToCartBtn.getAttribute('data-price') || 
                             price.replace(' kr', '').replace('Fra ', '').split(' -')[0];

            console.log('Modal data:', { baseName, image, defaultPrice });

            // Populate the modal
            const modalImage = document.getElementById('productModalImage');
            const modalSubtitle = document.getElementById('productModalSubtitle');
            const modalTitle = document.getElementById('productModalTitle');
            const modalDescription = document.getElementById('productModalDescription');
            const modalSizes = document.getElementById('productModalSizes');
            const modalPrice = document.getElementById('productModalPrice');
            
            if (modalImage) modalImage.src = imageSrc || '';
            if (modalSubtitle) modalSubtitle.textContent = subtitle;
            if (modalTitle) modalTitle.textContent = title;
            if (modalDescription) modalDescription.textContent = fullDescription;
            if (modalSizes) modalSizes.innerHTML = sizesHTML;
            if (modalPrice) modalPrice.textContent = price;

            // Update modal add to cart button
            const modalAddToCartBtn = document.getElementById('productModalAddToCart');
            if (modalAddToCartBtn) {
                // Set attributes
                modalAddToCartBtn.setAttribute('data-base-name', baseName);
                modalAddToCartBtn.setAttribute('data-image', image || imageSrc);
                modalAddToCartBtn.setAttribute('data-name', baseName + ' (Standard)');
                modalAddToCartBtn.setAttribute('data-price', defaultPrice);
                
                // Gem original tekst
                if (!modalAddToCartBtn.getAttribute('data-original-text')) {
                    modalAddToCartBtn.setAttribute('data-original-text', modalAddToCartBtn.textContent);
                }
            }

            // Show the modal
            productModalOverlay.classList.add('active');
            productModal.classList.add('active');
            document.body.style.overflow = 'hidden';
            
            // Initialize size selection for modal
            initModalSizeSelection();
        });
    });

    // Close modal
    if (productModalClose) {
        productModalClose.addEventListener('click', function() {
            productModalOverlay.classList.remove('active');
            productModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        });
    }

    if (productModalOverlay) {
        productModalOverlay.addEventListener('click', function() {
            productModalOverlay.classList.remove('active');
            productModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        });
    }

    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && productModal.classList.contains('active')) {
            productModalOverlay.classList.remove('active');
            productModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        }
    });
}

// ====== MODAL SIZE SELECTION ======

function initModalSizeSelection() {
    const modalSizes = document.getElementById('productModalSizes');
    const modalAddToCartBtn = document.getElementById('productModalAddToCart');
    
    if (!modalSizes || !modalAddToCartBtn) return;
    
    // Gem original tekst
    if (!modalAddToCartBtn.getAttribute('data-original-text')) {
        modalAddToCartBtn.setAttribute('data-original-text', modalAddToCartBtn.textContent);
    }
    
    // === NY KODE: Check om der er størrelser i modal ===
    const sizeElements = modalSizes.querySelectorAll('.size');
    if (sizeElements.length === 0) {
        console.log('Modal has no sizes, enabling button');
        modalAddToCartBtn.disabled = false;
        modalAddToCartBtn.classList.remove('btn-disabled');
        
        // Sæt korrekt tekst
        modalAddToCartBtn.textContent = modalAddToCartBtn.getAttribute('data-original-text') || 'Tilføj til kurv';
        return; // Stop her - ingen størrelsevalg nødvendigt
    }
    
    // Funktion til at opdatere modal knap
    function updateModalAddToCartButton() {
        const selectedSize = modalSizes.querySelector('.size.selected');
        if (selectedSize) {
            modalAddToCartBtn.disabled = false;
            modalAddToCartBtn.classList.remove('btn-disabled');
            modalAddToCartBtn.textContent = modalAddToCartBtn.getAttribute('data-original-text');
            
            // Opdater pris
            const newPrice = selectedSize.getAttribute('data-price');
            const variant = selectedSize.getAttribute('data-variant') || selectedSize.textContent.trim();
            const priceElement = document.getElementById('productModalPrice');
            
            if (priceElement && newPrice) {
                priceElement.textContent = newPrice + ' kr';
            }
            
            // Opdater knap data
            const baseName = modalAddToCartBtn.getAttribute('data-base-name') || 'Produkt';
            modalAddToCartBtn.setAttribute('data-name', baseName + ' (' + variant + ')');
            modalAddToCartBtn.setAttribute('data-price', newPrice);
            
        } else {
            modalAddToCartBtn.disabled = true;
            modalAddToCartBtn.classList.add('btn-disabled');
            modalAddToCartBtn.textContent = 'Vælg størrelse';
        }
    }
    
    // Tilføj event listeners til modal størrelser
    modalSizes.addEventListener('click', function(e) {
        if (e.target.classList.contains('size')) {
            // Fjern selected fra alle
            this.querySelectorAll('.size').forEach(s => s.classList.remove('selected'));
            
            // Tilføj selected til klikket
            e.target.classList.add('selected');
            
            // Opdater knap
            updateModalAddToCartButton();
        }
    });
    
    // Opdater modal knap ved start
    updateModalAddToCartButton();
    
    // Vælg første størrelse som standard
    const firstSize = modalSizes.querySelector('.size');
    if (firstSize && !modalSizes.querySelector('.size.selected')) {
        firstSize.classList.add('selected');
        updateModalAddToCartButton();
    }
}

// ====== 7. PRODUCT FILTERING ======

function initProductFiltering() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-card.detailed');
    
    if (filterButtons.length === 0 || productCards.length === 0) return;
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            this.classList.add('active');
            
            const filter = this.getAttribute('data-filter');
            
            // Filter product cards
            productCards.forEach(card => {
                if (filter === 'all' || card.getAttribute('data-category') === filter) {
                    card.style.display = 'block';
                    // Add fade in animation
                    card.style.animation = 'fadeIn 0.5s ease forwards';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// ====== 8. NOTIFICATION SYSTEM ======

function showNotification(message) {
    // Remove existing notifications
    document.querySelectorAll('.solace-notification').forEach(notification => {
        notification.remove();
    });
    
    // Create notification element
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.className = 'solace-notification';
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--color-accent);
        color: white;
        padding: 15px 25px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow-hover);
        z-index: 9999;
        animation: fadeInUp 0.3s ease;
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem;
        font-weight: 500;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'fadeInUp 0.3s ease reverse';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ====== 9. FIX FOR PRODUCTS WITHOUT SIZES ======

function fixProductsWithoutSizes() {
    document.querySelectorAll('.product-card').forEach(card => {
        const sizes = card.querySelectorAll('.size');
        const addToCartBtn = card.querySelector('.add-to-cart');
        
        if (!addToCartBtn) return;
        
        // Hvis produktet ikke har størrelser (som træningsbænken)
        if (sizes.length === 0) {
            console.log('Fixing product without sizes:', addToCartBtn);
            
            // Aktiver knappen
            addToCartBtn.disabled = false;
            addToCartBtn.classList.remove('btn-disabled');
            
            // Sæt korrekt tekst
            const originalText = addToCartBtn.getAttribute('data-original-text');
            if (originalText && originalText.includes('Vælg')) {
                addToCartBtn.textContent = 'Tilføj til kurv';
            }
            
            // Sæt data-attributter korrekt
            const baseName = addToCartBtn.getAttribute('data-base-name') || 
                           addToCartBtn.getAttribute('data-name') || 
                           'Produkt';
            const price = addToCartBtn.getAttribute('data-price') || '0';
            const image = addToCartBtn.getAttribute('data-image') || '';
            
            addToCartBtn.setAttribute('data-name', baseName);
            addToCartBtn.setAttribute('data-price', price);
            addToCartBtn.setAttribute('data-image', image);
        }
    });
}

// ====== 10. SYMMETRY FIXES ======

function fixProductCardSymmetry() {
    // Ensure all product cards have the same height within their row
    const productCards = document.querySelectorAll('.product-card');
    
    // Group cards by row (this is a simplified approach)
    // In a real implementation, you might want to use a more robust method
    const rows = [];
    let currentRow = [];
    let previousTop = null;
    
    productCards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        const cardTop = rect.top;
        
        if (previousTop !== null && Math.abs(cardTop - previousTop) > 10) {
            // New row
            rows.push(currentRow);
            currentRow = [card];
        } else {
            // Same row
            currentRow.push(card);
        }
        
        previousTop = cardTop;
    });
    
    if (currentRow.length > 0) {
        rows.push(currentRow);
    }
    
    // For each row, set all cards to the same height
    rows.forEach(row => {
        let maxHeight = 0;
        
        // Find max height
        row.forEach(card => {
            const cardHeight = card.offsetHeight;
            if (cardHeight > maxHeight) {
                maxHeight = cardHeight;
            }
        });
        
        // Apply max height to all cards in row
        row.forEach(card => {
            card.style.minHeight = maxHeight + 'px';
        });
    });
}

// Run symmetry fix on load and resize
window.addEventListener('load', function() {
    fixProductCardSymmetry();
    console.log('Page fully loaded, running symmetry fixes');
});

window.addEventListener('resize', fixProductCardSymmetry);

// Initialize on page load
window.addEventListener('DOMContentLoaded', function() {
    console.log('DOM fully loaded and parsed');
});

// Design page specific JavaScript
document.addEventListener('DOMContentLoaded', function() {
    console.log('Design page loaded');
    
    // Initialize only necessary functionality
    initCart();
    initMobileMenu();
    updateCartCount();
    
    // ====== DESIGN PAGE ENHANCEMENTS ======
    
    // 1. Animate principle cards when they enter viewport
    const principleCards = document.querySelectorAll('.principle-card');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    principleCards.forEach(card => {
        observer.observe(card);
    });
    
    // 2. Scroll to top button
    const scrollToTopBtn = document.getElementById('scrollToTop');
    
    if (scrollToTopBtn) {
        // Show/hide button based on scroll position
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                scrollToTopBtn.classList.add('visible');
            } else {
                scrollToTopBtn.classList.remove('visible');
            }
        });
        
        // Scroll to top when clicked
        scrollToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    // 3. Material cards hover enhancement
    const materialCards = document.querySelectorAll('.material-card');
    
    materialCards.forEach(card => {
        // Add a subtle delay for staggered animation
        const index = Array.from(materialCards).indexOf(card);
        card.style.transitionDelay = `${index * 0.05}s`;
    });
    
    console.log('Design page enhancements initialized successfully');
});