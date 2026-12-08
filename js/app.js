import { startApp } from './core/shell.js';
import { bookingPage, notificationsPage, profilePage } from './core/pages.js';
import { login } from './pages/login.js';
import { overview, users, vehicles, bookings, payments, complaints, flagged, documents, audit, blocked } from './pages/admin.js';

startApp({
  role: 'admin', roleLabel: 'Admin', home: '/', loginPath: '/login',
  nav: [['/', 'Overview', 'grid'], ['/vehicles', 'Verify vehicles', 'shield'], ['/users', 'Users', 'users'], ['/bookings', 'Bookings', 'list'],
        ['/payments', 'Payments & payouts', 'wallet'], ['/complaints', 'Complaints', 'alert'], ['/flagged', 'Flagged chats', 'chat'],
        ['/documents', 'Expiring documents', 'file'], ['/blocked', 'Blocked plates', 'car'], ['/audit', 'Activity log', 'cal'],
        ['/notifications', 'Notifications', 'bell', true], ['/profile', 'Password', 'user']],
  routes: [['/', overview], ['/vehicles', vehicles], ['/users', users], ['/bookings', bookings], ['/payments', payments], ['/complaints', complaints],
           ['/flagged', flagged], ['/documents', documents], ['/blocked', blocked], ['/audit', audit],
           ['/booking/(?<id>\\d+)', bookingPage], ['/notifications', notificationsPage], ['/profile', profilePage]],
  publicRoutes: [['/', login], ['/login', login]]
});
