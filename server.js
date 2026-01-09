const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API endpoint to receive orders
app.post('/api/orders', (req, res) => {
    console.log('📦 Order received!');
    console.log('Customer:', req.body.alias);
    console.log('Phone:', req.body.phone);
    console.log('Total:', req.body.total);
    
    // Generate order ID
    const orderId = 'ORD-' + Date.now();
    
    // Save order to file
    const orderData = {
        ...req.body,
        orderId: orderId,
        date: new Date().toISOString(),
        status: 'pending'
    };
    
    // Save to orders.json
    let orders = [];
    try {
        if (fs.existsSync('orders.json')) {
            const data = fs.readFileSync('orders.json', 'utf8');
            orders = JSON.parse(data);
        }
    } catch (e) {
        orders = [];
    }
    
    orders.push(orderData);
    fs.writeFileSync('orders.json', JSON.stringify(orders, null, 2));
    
    res.json({
        success: true,
        message: 'Order received successfully!',
        orderId: orderId,
        paymentInstructions: {
            mpesaTill: '987654',
            pochiBusiness: 'ORCHARD ENIGMA LTD',
            paybill: '987654',
            reference: req.body.alias
        }
    });
});

// Get all orders (for admin)
app.get('/api/orders', (req, res) => {
    try {
        let orders = [];
        if (fs.existsSync('orders.json')) {
            const data = fs.readFileSync('orders.json', 'utf8');
            orders = JSON.parse(data);
        }
        res.json({ success: true, orders: orders });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Admin page
app.get('/admin', (req, res) => {
    const adminPage = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Admin - Orchard Enigma</title>
        <style>
            body { font-family: Arial; padding: 20px; background: #0a290a; color: white; }
            .order { background: rgba(255,255,255,0.1); padding: 15px; margin: 10px 0; border-radius: 5px; }
            h1 { color: #4caf50; }
            .stats { display: flex; gap: 20px; margin: 20px 0; }
            .stat-box { background: rgba(76,175,80,0.2); padding: 15px; border-radius: 5px; flex: 1; }
        </style>
    </head>
    <body>
        <h1>🍎 Orchard Enigma Admin</h1>
        <div class="stats">
            <div class="stat-box">
                <h3>Total Orders</h3>
                <p id="totalOrders">0</p>
            </div>
            <div class="stat-box">
                <h3>Total Revenue</h3>
                <p id="totalRevenue">KSh 0</p>
            </div>
        </div>
        <div id="orders"></div>
        <script>
            async function loadOrders() {
                const response = await fetch('/api/orders');
                const data = await response.json();
                
                if (data.success) {
                    displayOrders(data.orders);
                }
            }
            
            function displayOrders(orders) {
                const container = document.getElementById('orders');
                const totalOrders = document.getElementById('totalOrders');
                const totalRevenue = document.getElementById('totalRevenue');
                
                totalOrders.textContent = orders.length;
                
                let revenue = 0;
                orders.forEach(order => revenue += order.total);
                totalRevenue.textContent = 'KSh ' + revenue;
                
                let html = '';
                orders.forEach(order => {
                    html += \`
                        <div class="order">
                            <h3>\${order.orderId}</h3>
                            <p><strong>Alias:</strong> \${order.alias}</p>
                            <p><strong>Phone:</strong> \${order.phone}</p>
                            <p><strong>Total:</strong> KSh \${order.total}</p>
                            <p><strong>Date:</strong> \${new Date(order.date).toLocaleString()}</p>
                            <p><strong>Status:</strong> \${order.status}</p>
                            <hr>
                        </div>
                    \`;
                });
                
                container.innerHTML = html || '<p>No orders yet</p>';
            }
            
            loadOrders();
            setInterval(loadOrders, 10000); // Refresh every 10 seconds
        </script>
    </body>
    </html>
    `;
    
    res.send(adminPage);
});

// Start server
app.listen(PORT, () => {
    console.log('✅ Server started successfully!');
    console.log('🌐 Frontend: http://localhost:3000');
    console.log('👨‍💼 Admin: http://localhost:3000/admin');
    console.log('📊 API: http://localhost:3000/api/orders');
});