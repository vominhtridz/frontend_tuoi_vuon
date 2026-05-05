// src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  CloudRain, Sun, Power, Clock, AlertTriangle, 
  MapPin, Droplets, Activity, Trash2, Plus, CalendarPlus, Loader2,
  CheckCircle, XCircle, Info, Wifi, WifiOff, Terminal
} from 'lucide-react';

const API_BASE = 'https://backend-hethongtuoivuon.onrender.com/api'; 

function App() {
  const [systemState, setSystemState] = useState({ pumpState: false, isRaining: false });
  const [history, setHistory] = useState([]);
  const [schedules, setSchedules] = useState([]);
  
  const [newTime, setNewTime] = useState('');
  const [newDuration, setNewDuration] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });
  const notifTimeout = useRef(null);

  // Theo dõi thời gian thực và trạng thái kết nối
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isConnected, setIsConnected] = useState(true);

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    if (notifTimeout.current) clearTimeout(notifTimeout.current);
    notifTimeout.current = setTimeout(() => {
      setNotification({ show: false, message: '', type: '' });
    }, 4000); 
  };

  const fetchData = async () => {
    try {
      const [stateRes, histRes, schedRes] = await Promise.all([
        axios.get(`${API_BASE}/status`),
        axios.get(`${API_BASE}/history`),
        axios.get(`${API_BASE}/schedules`)
      ]);
      setSystemState(stateRes.data);
      setHistory(histRes.data);
      setSchedules(schedRes.data);
      setIsConnected(true);
    } catch (error) {
      console.error("Lỗi kết nối Server", error);
      setIsConnected(false); // Báo mất kết nối
    }
  };

  useEffect(() => {
    fetchData();
    const dataInterval = setInterval(fetchData, 5000); 
    const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000); // Cập nhật đồng hồ mỗi giây
    return () => {
      clearInterval(dataInterval);
      clearInterval(timeInterval);
    };
  }, []);

  const handleActionWithLoading = async (actionFn, successMessage, successType = 'success') => {
    setIsLoading(true);
    try {
      await actionFn();
      await fetchData(); 
      if (successMessage) showNotification(successMessage, successType);
    } catch (error) {
      console.error("Lỗi khi thực thi lệnh:", error);
      showNotification("CÓ LỖI XẢY RA", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const togglePump = () => {
    const isTurningOn = !systemState.pumpState;
    handleActionWithLoading(
      async () => {
        await axios.post(`${API_BASE}/pump`, { pumpState: isTurningOn });
      },
      isTurningOn ? "ĐÃ BẬT BƠM" : "ĐÃ TẮT BƠM",
      isTurningOn ? "success" : "info"
    );
  };

  const addSchedule = (e) => {
    e.preventDefault();
    if (!newTime || !newDuration) return;
    handleActionWithLoading(
      async () => {
        await axios.post(`${API_BASE}/schedules`, { time: newTime, durationMinutes: Number(newDuration) });
        setNewTime(''); 
        setNewDuration('');
      },
      "ĐÃ LƯU LỊCH TƯỚI",
      "success"
    );
  };

  const deleteSchedule = (id) => {
    handleActionWithLoading(
      async () => {
        await axios.delete(`${API_BASE}/schedules/${id}`);
      },
      "ĐÃ XÓA LỊCH",
      "warning"
    );
  };

  const clearAllHistory = () => {
    if (window.confirm("BẠN CÓ CHẮC CHẮN MUỐN XÓA TOÀN BỘ LỊCH SỬ KHÔNG?")) {
      handleActionWithLoading(
        async () => {
          await axios.delete(`${API_BASE}/history`);
        },
        "ĐÃ XÓA SẠCH",
        "warning"
      );
    }
  };

  const isScheduleActive = schedules.some(sched => {
    if (!sched.time) return false;
    const [h, m] = sched.time.split(':').map(Number);
    const startMinutes = h * 60 + m;
    const endMinutes = startMinutes + sched.durationMinutes;
    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  });

  const isPumpDemanded = systemState.pumpState || isScheduleActive;
  const actualPumpRunning = isPumpDemanded && !systemState.isRaining;

  // Hàm phân loại màu sắc và Icon cho từng dòng Log
  const getLogStyle = (actionText) => {
    const text = actionText.toUpperCase();
    if (text.includes("LỖI") || text.includes("MƯA") || text.includes("NGẮT")) {
      return { color: "text-red-700", bg: "bg-red-50", border: "border-red-200", icon: <XCircle className="w-8 h-8 text-red-600 min-w-[32px]"/> };
    }
    if (text.includes("CẢNH BÁO") || text.includes("OFFLINE")) {
      return { color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", icon: <AlertTriangle className="w-8 h-8 text-orange-500 min-w-[32px]"/> };
    }
    if (text.includes("HỆ THỐNG") || text.includes("RESET")) {
      return { color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200", icon: <Terminal className="w-8 h-8 text-blue-500 min-w-[32px]"/> };
    }
    return { color: "text-emerald-800", bg: "bg-white", border: "border-slate-200", icon: <CheckCircle className="w-8 h-8 text-emerald-500 min-w-[32px]"/> };
  };

  return (
    <div className="min-h-screen bg-slate-200 p-4 md:p-8 font-sans text-slate-900 selection:bg-blue-300 relative overflow-x-hidden">
      
      {/* --- THÔNG BÁO POPUP --- */}
      <div className={`fixed top-8 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-[100] transition-all duration-500 transform ${notification.show ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-32 opacity-0 scale-90 pointer-events-none'}`}>
        <div className={`flex items-center justify-center gap-4 px-6 py-6 rounded-3xl border-4 shadow-2xl ${
          notification.type === 'success' ? 'bg-green-500 border-green-700 text-white' :
          notification.type === 'warning' ? 'bg-orange-500 border-orange-700 text-white' :
          notification.type === 'error' ? 'bg-red-600 border-red-800 text-white' :
          'bg-blue-500 border-blue-700 text-white'
        }`}>
          {notification.type === 'success' && <CheckCircle className="w-10 h-10 flex-shrink-0 animate-pulse" strokeWidth={3} />}
          {notification.type === 'warning' && <AlertTriangle className="w-10 h-10 flex-shrink-0 animate-pulse" strokeWidth={3} />}
          {notification.type === 'error' && <XCircle className="w-10 h-10 flex-shrink-0 animate-pulse" strokeWidth={3} />}
          {(notification.type === 'info') && <Info className="w-10 h-10 flex-shrink-0 animate-pulse" strokeWidth={3} />}
          <span className="text-xl md:text-2xl font-black tracking-wide text-center">
            {notification.message}
          </span>
        </div>
      </div>

      {/* --- LOADING --- */}
      {isLoading && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[60] flex flex-col items-center justify-center transition-all">
          <Loader2 className="w-20 h-20 text-white animate-spin mb-6" />
          <span className="text-white text-2xl md:text-3xl font-black tracking-widest animate-pulse drop-shadow-2xl">
            ĐANG XỬ LÝ...
          </span>
        </div>
      )}

      <div className="max-w-3xl mx-auto space-y-8 pt-4 pb-10">
        
        {/* --- THANH TRẠNG THÁI HỆ THỐNG (MỚI) --- */}
        <div className="flex justify-between items-center bg-slate-800 text-white px-6 py-4 rounded-3xl shadow-lg border-4 border-slate-700">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-blue-400" />
            <span className="text-xl font-bold tracking-widest">
              {currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
          <div className={`flex items-center gap-2 px-4 py-1 rounded-full font-bold text-sm uppercase tracking-wide ${isConnected ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
            {isConnected ? (
              <><Wifi className="w-5 h-5 animate-pulse" /> Đã kết nối</>
            ) : (
              <><WifiOff className="w-5 h-5" /> Mất mạng</>
            )}
          </div>
        </div>

        {/* --- HEADER --- */}
        <div className="bg-slate-900 rounded-[2.5rem] shadow-xl p-8 md:p-10 flex flex-col items-center gap-6 border-[6px] border-slate-800">
          <div className="text-white text-center">
            <h1 className="text-3xl md:text-4xl font-black tracking-wider flex items-center justify-center text-emerald-400 mb-4">
              <Droplets className="mr-3 w-10 h-10 md:w-12 md:h-12" />
              HỆ THỐNG TƯỚI
            </h1>
            <p className="text-xl md:text-2xl font-bold text-slate-300 flex items-center justify-center">
              <MapPin className="mr-2 w-6 h-6" />
              Quảng Phú, Cư M'gar
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-3xl shadow-inner border-4 border-slate-300 w-full md:w-auto flex justify-center">
            {systemState.isRaining ? (
              <div className="flex items-center text-blue-700 gap-4">
                <CloudRain className="w-12 h-12" strokeWidth={3} /> 
                <span className="text-2xl font-black tracking-widest">ĐANG MƯA</span>
              </div>
            ) : (
              <div className="flex items-center text-orange-600 gap-4">
                <Sun className="w-12 h-12" strokeWidth={3} /> 
                <span className="text-2xl font-black tracking-widest">TRỜI NẮNG</span>
              </div>
            )}
          </div>
        </div>

        {/* --- CẢNH BÁO --- */}
        {isPumpDemanded && systemState.isRaining && (
          <div className="bg-yellow-500 border-4 border-yellow-700 text-slate-900 p-6 rounded-[2rem] shadow-lg flex flex-col items-center text-center gap-4">
            <AlertTriangle className="w-16 h-16 text-red-600 animate-pulse" />
            <div>
              <h3 className="text-2xl font-black uppercase mb-2">Cảnh báo: Tự ngắt!</h3>
              <p className="text-lg font-bold text-slate-800">
                Hệ thống đang có lệnh BẬT, nhưng bơm đã được ngắt điện an toàn vì trời đang mưa.
              </p>
            </div>
          </div>
        )}

        {/* --- CARD 1: ĐIỀU KHIỂN BƠM --- */}
        <div className="bg-white rounded-[2.5rem] shadow-xl border-[6px] border-slate-300 p-8 flex flex-col items-center">
          <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center w-full justify-center pb-4 border-b-4 border-slate-200 uppercase">
            <Power className="mr-3 text-emerald-600 w-8 h-8" strokeWidth={3}/> 
            Bơm 24V 
          </h2>
          
          <div className="flex justify-center w-full my-6">
            <button 
              onClick={togglePump}
              disabled={isLoading || !isConnected}
              className={`w-64 h-64 md:w-72 md:h-72 rounded-full flex flex-col items-center justify-center transition-all duration-300 active:scale-95 border-[16px] shadow-xl ${
                actualPumpRunning 
                  ? 'bg-emerald-500 border-emerald-200 text-white shadow-emerald-500/50' 
                  : 'bg-red-500 border-red-200 text-white shadow-red-500/50' 
              } ${!isConnected && 'opacity-60 grayscale'}`}
            >
              <Power size={80} strokeWidth={actualPumpRunning ? 4 : 3} className={actualPumpRunning ? "animate-pulse" : ""} />
              <span className="mt-4 text-2xl font-black tracking-widest text-center px-4 leading-tight">
                {actualPumpRunning 
                  ? (systemState.pumpState ? 'ĐANG BẬT' : 'CHẠY THEO LỊCH') 
                  : 'ĐANG TẮT'}
              </span>
            </button>
          </div>

          <p className="mt-6 text-lg font-bold text-slate-500 bg-slate-100 px-6 py-3 rounded-full text-center border-4 border-slate-200 w-full">
            👆 Chạm vào nút tròn để BẬT / TẮT
          </p>
        </div>

        {/* --- CARD 2: ĐẶT LỊCH HẸN GIỜ --- */}
        <div className="bg-white rounded-[2.5rem] shadow-xl border-[6px] border-slate-300 p-8">
          <h2 className="text-2xl font-black text-slate-800 mb-8 flex items-center justify-center pb-4 border-b-4 border-slate-200 uppercase">
            <CalendarPlus className="mr-3 text-blue-600 w-8 h-8" strokeWidth={3}/> 
            Lặp lại Hằng ngày
          </h2>
          
          <form onSubmit={addSchedule} className="bg-slate-100 p-6 rounded-3xl border-4 border-slate-200 mb-8">
            <div className="flex flex-row gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-lg font-black text-slate-700 uppercase mb-2">Giờ bật</label>
                <input 
                  type="time" 
                  value={newTime} 
                  onChange={e => setNewTime(e.target.value)} 
                  required 
                  className="w-full border-4 border-slate-300 rounded-2xl px-4 py-4 text-2xl font-black text-slate-900 focus:border-blue-600 outline-none bg-white text-center" 
                />
              </div>
              <div className="w-1/2">
                <label className="block text-lg font-black text-slate-700 uppercase mb-2">Số phút</label>
                <input 
                  type="number" 
                  placeholder="Phút" 
                  value={newDuration} 
                  onChange={e => setNewDuration(e.target.value)} 
                  required 
                  min="1"
                  className="w-full border-4 border-slate-300 rounded-2xl px-4 py-4 text-2xl font-black text-slate-900 focus:border-blue-600 outline-none bg-white text-center" 
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              disabled={isLoading || !isConnected}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-2xl hover:bg-blue-700 shadow-lg flex items-center justify-center uppercase tracking-widest border-b-[8px] border-blue-800 active:border-b-0 active:translate-y-2 disabled:opacity-60"
            >
              <Plus className="mr-2 w-8 h-8" strokeWidth={4}/> LƯU LỊCH
            </button>
          </form>

          {/* DANH SÁCH LỊCH */}
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {schedules.length === 0 && (
              <div className="p-8 bg-slate-50 rounded-2xl border-4 border-dashed border-slate-300 text-center">
                <p className="text-slate-400 text-xl font-bold">Chưa có lịch nào</p>
              </div>
            )}
            {schedules.map(s => (
              <li key={s._id} className="flex justify-between items-center bg-white p-6 rounded-2xl border-4 border-slate-200 shadow-md">
                <div className="flex items-center text-2xl font-black text-slate-800">
                  <Clock className="w-8 h-8 mr-3 text-emerald-600" strokeWidth={3} />
                  {s.time} <span className="mx-3 text-slate-300">|</span> <span className="text-blue-700">{s.durationMinutes} p</span>
                </div>
                <button 
                  onClick={() => deleteSchedule(s._id)} 
                  disabled={isLoading}
                  className="bg-red-100 text-red-600 p-4 rounded-xl border-4 border-red-200 hover:bg-red-500 hover:text-white"
                  title="Xóa lịch"
                >
                  <Trash2 className="w-8 h-8" strokeWidth={3} />
                </button>
              </li>
            ))}
          </div>
        </div>

        {/* --- CARD LỊCH SỬ THÔNG MINH --- */}
        <div className="bg-white rounded-[2.5rem] shadow-xl border-[6px] border-slate-300 p-8">
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4 border-b-4 border-slate-200 pb-6">
            <h2 className="text-2xl font-black text-slate-800 flex items-center uppercase">
              <Activity className="mr-3 text-slate-700 w-8 h-8" strokeWidth={3}/> 
              Nhật Ký Hệ Thống
            </h2>
            <button 
              onClick={clearAllHistory}
              disabled={isLoading || history.length === 0}
              className="bg-red-100 text-red-600 px-6 py-3 rounded-xl border-4 border-red-300 hover:bg-red-600 hover:text-white font-black text-lg flex items-center transition-all disabled:opacity-50 disabled:grayscale w-full md:w-auto justify-center"
            >
              <Trash2 className="mr-2 w-6 h-6" strokeWidth={3} /> 
              XÓA TẤT CẢ
            </button>
          </div>
          
          <div className="max-h-[500px] overflow-y-auto border-4 border-slate-200 rounded-2xl bg-slate-100">
            <table className="w-full text-left border-collapse">
              <tbody className="text-lg font-bold">
                {history.length === 0 && (
                  <tr><td className="p-8 text-center text-slate-400 bg-white">Chưa có hoạt động nào</td></tr>
                )}
                {history.map((h, i) => {
                  const logDate = new Date(h.timestamp);
                  const timeString = logDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                  const dateString = logDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                  
                  // Lấy màu sắc và icon phân loại theo nội dung lỗi / hệ thống / bình thường
                  const style = getLogStyle(h.action);

                  return (
                    <tr key={i} className={`border-b-4 last:border-0 ${style.border} ${style.bg} transition-colors`}>
                      <td className="p-4 border-r-4 border-slate-200 text-center align-middle w-[100px] bg-white/50">
                        <div className="text-xl font-black text-slate-800">{timeString}</div>
                        <div className="text-sm text-slate-500 mt-1 font-semibold">{dateString}</div>
                      </td>
                      <td className={`p-4 align-middle ${style.color}`}>
                        <div className="flex items-center gap-3">
                          {style.icon}
                          <span className="leading-snug">{h.action}</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;