import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, Image as ImageIcon, X, Upload, Link as LinkIcon } from 'lucide-react';
import axiosClient from '../../utils/axiosClient';

const AdminBanners = () => {
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadMode, setUploadMode] = useState('FILE');
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);
    const [formData, setFormData] = useState({
        title: '',
        imageUrl: '',
        targetLink: '',
        status: 'ACTIVE'
    });

    const fetchBanners = async () => {
        setLoading(true);
        try {
            const res = await axiosClient.get('/admin/banners');
            const responseData = res?.data?.data || res?.data || res;
            setBanners(Array.isArray(responseData) ? responseData : []);
        } catch (error) {
            console.error('Lỗi tải danh sách banner:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBanners();
    }, []);

    const filteredBanners = banners.filter(banner => banner.type !== 'VIDEO');

    const processFile = (file) => {
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Vui lòng chọn file hình ảnh hợp lệ!');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Kích thước file quá lớn (tối đa 5MB). Vui lòng chọn file nhẹ hơn hoặc dùng link URL.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            setFormData(prev => ({ ...prev, imageUrl: event.target.result }));
        };
        reader.readAsDataURL(file);
    };

    const handleFileChange = (event) => processFile(event.target.files[0]);

    const handlePaste = (event) => {
        const items = event.clipboardData?.items;
        if (!items) return;

        for (const item of items) {
            if (item.type.includes('image')) {
                processFile(item.getAsFile());
                event.preventDefault();
                break;
            }
        }
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleOpenModal = (banner = null) => {
        if (banner) {
            setEditingId(banner.id);
            setFormData({
                title: banner.title,
                imageUrl: banner.imageUrl,
                targetLink: banner.targetLink || '',
                status: banner.status
            });
            setUploadMode(banner.imageUrl?.startsWith('data:') ? 'FILE' : 'URL');
        } else {
            setEditingId(null);
            setFormData({ title: '', imageUrl: '', targetLink: '', status: 'ACTIVE' });
            setUploadMode('FILE');
        }
        setIsModalOpen(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!formData.imageUrl) {
            alert('Vui lòng cung cấp link hoặc upload file hình ảnh!');
            return;
        }

        setIsSubmitting(true);
        try {
            const payload = { ...formData, type: 'IMAGE' };
            if (editingId) {
                await axiosClient.put(`/admin/banners/${editingId}`, payload);
                alert('Cập nhật thành công!');
            } else {
                await axiosClient.post('/admin/banners', payload);
                alert('Thêm mới thành công!');
            }
            setIsModalOpen(false);
            fetchBanners();
        } catch (error) {
            alert(error.response?.data?.message || 'Có lỗi xảy ra khi lưu.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleToggleStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'HIDDEN' ? 'ACTIVE' : 'HIDDEN';
        try {
            await axiosClient.put(`/admin/banners/${id}/status`, { status: newStatus });
            fetchBanners();
        } catch (error) {
            alert('Lỗi cập nhật trạng thái');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa mục này?')) {
            try {
                await axiosClient.delete(`/admin/banners/${id}`);
                fetchBanners();
            } catch (error) {
                alert('Lỗi khi xóa');
            }
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-xl font-bold text-gray-800">Quản lý Banner khuyến mãi</h1>
                    <p className="text-sm text-gray-500 mt-1">Quản lý banner khuyến mãi</p>
                </div>
                <button onClick={() => handleOpenModal()} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm">
                    <Plus size={18} /> Thêm Banner
                </button>
            </div>

            {loading ? (
                <div className="text-center py-12 text-gray-500">Đang tải banner...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredBanners.map(banner => (
                        <div key={banner.id} className={`border rounded-xl overflow-hidden transition-all flex flex-col ${banner.status === 'HIDDEN' ? 'opacity-60 grayscale-[50%]' : 'hover:shadow-md'}`}>
                            <div className="h-40 bg-slate-900 relative flex items-center justify-center overflow-hidden">
                                {banner.imageUrl ? (
                                    <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                                ) : (
                                    <ImageIcon size={40} className="text-gray-500" />
                                )}
                                <div className="absolute top-2 right-2">
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold text-white shadow-sm ${banner.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                                        {banner.status === 'ACTIVE' ? 'ĐANG HIỂN THỊ' : 'ĐANG ẨN'}
                                    </span>
                                </div>
                            </div>
                            <div className="p-4 flex-1 flex flex-col">
                                <h3 className="font-bold text-gray-800 line-clamp-1">{banner.title}</h3>
                                <p className="text-xs text-blue-500 mt-1 line-clamp-1 truncate">{banner.targetLink || 'Không có link liên kết'}</p>
                                <div className="flex items-center gap-2 mt-auto pt-4 border-t border-gray-100">
                                    <button onClick={() => handleToggleStatus(banner.id, banner.status)} className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md text-xs font-semibold transition-colors">
                                        {banner.status === 'HIDDEN' ? <><Eye size={14} /> Hiện</> : <><EyeOff size={14} /> Ẩn</>}
                                    </button>
                                    <button onClick={() => handleOpenModal(banner)} className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-md text-xs font-semibold transition-colors">
                                        <Edit size={14} /> Sửa
                                    </button>
                                    <button onClick={() => handleDelete(banner.id)} className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-md text-xs font-semibold transition-colors">
                                        <Trash2 size={14} /> Xóa
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {filteredBanners.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            Chưa có banner nào.
                        </div>
                    )}
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onPaste={handlePaste}>
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
                        <div className="p-4 flex justify-between items-center border-b border-gray-100 bg-slate-50">
                            <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                <ImageIcon size={20} className="text-blue-600" />
                                {editingId ? 'Chỉnh sửa' : 'Thêm mới'} Banner
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-red-500"><X size={24} /></button>
                        </div>

                        <div className="p-6 max-h-[70vh] overflow-y-auto">
                            <form id="bannerForm" onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-800 mb-1">Tên chiến dịch *</label>
                                    <input required type="text" name="title" value={formData.title} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none" />
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-sm font-bold text-gray-800">Hình ảnh Banner *</label>
                                        <div className="flex items-center gap-2">
                                            <button type="button" onClick={() => setUploadMode('FILE')} className={`text-xs font-semibold px-2 py-1 rounded transition-colors ${uploadMode === 'FILE' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'}`}>Tải file lên</button>
                                            <button type="button" onClick={() => setUploadMode('URL')} className={`text-xs font-semibold px-2 py-1 rounded transition-colors ${uploadMode === 'URL' ? 'bg-blue-100 text-blue-700' : 'text-gray-500 hover:bg-gray-100'}`}>Dán link URL</button>
                                        </div>
                                    </div>

                                    {uploadMode === 'FILE' ? (
                                        <div
                                            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
                                            onDragLeave={() => setIsDragging(false)}
                                            onDrop={(event) => {
                                                event.preventDefault();
                                                setIsDragging(false);
                                                processFile(event.dataTransfer.files[0]);
                                            }}
                                            onClick={() => fileInputRef.current?.click()}
                                            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 bg-gray-50'}`}
                                        >
                                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                                            <div className="flex flex-col items-center gap-2 text-gray-500">
                                                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center"><Upload size={20} /></div>
                                                <p className="text-xs font-medium text-gray-700">Click hoặc kéo thả ảnh vào đây</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <LinkIcon size={16} className="absolute left-3 top-3 text-gray-400" />
                                            <input required type="text" name="imageUrl" value={formData.imageUrl} onChange={handleChange} className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:border-blue-500 outline-none" placeholder="https://.../banner.jpg" />
                                        </div>
                                    )}

                                    {formData.imageUrl && (
                                        <div className="mt-3 relative group">
                                            <img src={formData.imageUrl} alt="Preview" className="w-full h-36 object-cover rounded-lg border border-gray-200" />
                                            <button type="button" onClick={() => setFormData(prev => ({ ...prev, imageUrl: '' }))} className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 shadow hover:bg-red-700 transition-colors"><X size={14} /></button>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-800 mb-1">Link đích</label>
                                    <input type="text" name="targetLink" value={formData.targetLink} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none" placeholder="/khuyen-mai" />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-gray-800 mb-1">Trạng thái hiển thị</label>
                                    <select name="status" value={formData.status} onChange={handleChange} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-blue-500 outline-none">
                                        <option value="ACTIVE">Hiển thị ngay</option>
                                        <option value="HIDDEN">Ẩn (Bản nháp)</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-300 transition-colors">Hủy</button>
                            <button type="submit" form="bannerForm" disabled={isSubmitting} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors disabled:opacity-50">
                                {isSubmitting ? 'Đang lưu...' : 'Lưu'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminBanners;
