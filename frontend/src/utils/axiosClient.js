import axios from 'axios';

const PUBLIC_PATHS = [
    '/',
    '/product',
    '/cart',
    '/blog',
    '/tra-cuu-bao-hanh',
    '/About',
    '/lien-he',
    '/lien-he-b2b',
    '/auth',
    '/login',
    '/admin/login'
];

const isPublicPath = (pathname) => PUBLIC_PATHS.some((path) =>
    path === '/'
        ? pathname === path
        : pathname === path || pathname.startsWith(`${path}/`)
);

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'https://hunghuytech.onrender.com/api/v1',
    headers: {
        'Content-Type': 'application/json',
    }
});

// Interceptor 1: Tự động gắn Token vào Request trước khi gửi lên Server
axiosClient.interceptors.request.use(
    (config) => {
        // Phân loại: Nếu gọi API có chữ /admin thì dùng adminToken, ngược lại dùng accessToken
        const isAdminApi = config.url?.includes('/admin');
        const token = isAdminApi ? localStorage.getItem('adminToken') : localStorage.getItem('accessToken');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor 2: Bắt lỗi Response từ Server trả về
axiosClient.interceptors.response.use(
    (response) => {
        // Nếu Backend trả về body rỗng (VD: status 201 Created hoặc 204 No Content)
        // Trả về toàn bộ response để Frontend có thể lấy được response.status
        if (response.data === "" || response.data === undefined || response.data === null) {
            return response;
        }

        // Trả về thẳng data để code ngắn gọn đối với các API GET/POST có dữ liệu
        return response.data;
    },
    (error) => {
        if (error.response?.status === 401) {
            const url = error.config?.url || '';
            const isAuthEndpoint =
                url.includes('/login') ||
                url.includes('/register') ||
                url.includes('/google');
            const isAdminApi = url.includes('/admin');
            const currentPath = window.location.pathname;
            const isOnPublicPage = isPublicPath(currentPath);

            if (!isAuthEndpoint) {
                if (isAdminApi) {
                    localStorage.removeItem('adminToken');
                    localStorage.removeItem('adminInfo');
                    if (!isOnPublicPage && currentPath !== '/admin/login') {
                        window.location.href = '/admin/login';
                    }
                } else {
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('userInfo');
                    if (!isOnPublicPage && currentPath !== '/auth' && currentPath !== '/login') {
                        window.location.href = '/auth';
                    }
                }
            }
        }
        return Promise.reject(error);
    }
);

export default axiosClient;