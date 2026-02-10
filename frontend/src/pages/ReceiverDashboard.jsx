import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import axios from 'axios';

const ReceiverDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimData, setClaimData] = useState({
    people_needed: '',
    delivery_mode: 'pickup',
    reason: ''
  });
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [myClaims, setMyClaims] = useState([]);
  const [prevClaimStatusById, setPrevClaimStatusById] = useState({});
  const [toasts, setToasts] = useState([]);

  const API_URL = 'http://localhost:4000/api';

  useEffect(() => {
    fetchItems();
    fetchMyClaims();
    const interval = setInterval(() => {
      fetchItems();
      fetchMyClaims();
    }, 5000); // Refresh every 5 seconds for countdown updates
    return () => clearInterval(interval);
  }, []);

  // Update countdowns every second
  useEffect(() => {
    const countdownInterval = setInterval(() => {
      setItems(prevItems => {
        return prevItems.map(item => {
          if (item.claim_window_start && item.claim_window_remaining !== null) {
            const windowStart = new Date(item.claim_window_start);
            const now = new Date();
            const windowEnd = new Date(windowStart.getTime() + 2 * 60 * 1000); // 2 minutes
            const remaining = Math.max(0, Math.round((windowEnd - now) / 1000));
            
            return {
              ...item,
              claim_window_remaining: remaining,
              claim_window_expired: remaining === 0
            };
          }
          return item;
        });
      });
    }, 1000); // Update every second

    return () => clearInterval(countdownInterval);
  }, []);

  const fetchItems = async () => {
    try {
      const response = await axios.get(`${API_URL}/items`);
      setItems(response.data);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyClaims = async () => {
    try {
      const response = await axios.get(`${API_URL}/claim/my-claims`);
      const claims = response.data;

      // Detect status changes and create toasts
      const nextStatusById = { ...prevClaimStatusById };
      claims.forEach((c) => {
        const prev = prevClaimStatusById[c.id];
        if (prev && prev !== c.status) {
          if (c.status === 'assigned') {
            addToast(`Claim accepted: ${c.title}`, 'success');
          } else if (c.status === 'cancelled') {
            addToast(`Claim rejected: ${c.title}`, 'error');
          } else if (c.status === 'picked') {
            addToast(`Volunteer picked up: ${c.title}`, 'info');
          } else if (c.status === 'completed') {
            addToast(`Delivery completed: ${c.title}`, 'success');
          }
        }
        nextStatusById[c.id] = c.status;
      });
      setPrevClaimStatusById(nextStatusById);
      setMyClaims(claims);
    } catch (error) {
      // Non-blocking
      console.error('Error fetching my claims:', error);
    }
  };

  const addToast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  const handleClaimClick = (item) => {
    // Prevent claiming expired items
    if (item.hours_until_expiry <= 0) {
      alert('This food item has expired and cannot be claimed.');
      return;
    }
    // Prevent claiming if claim window has expired
    if (item.claim_window_expired) {
      alert('The claim window for this item has expired.');
      return;
    }
    setSelectedItem(item);
    setShowClaimForm(true);
    setClaimSuccess(false);
    setClaimData({ people_needed: '', delivery_mode: 'pickup', reason: '' });
  };

  const formatCountdown = (seconds) => {
    if (seconds === null || seconds === undefined) return null;
    if (seconds <= 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/claim`, {
        item_id: selectedItem.id,
        ...claimData,
        people_needed: parseInt(claimData.people_needed)
      });
      setClaimSuccess(true);
      setTimeout(() => {
        setShowClaimForm(false);
        fetchItems();
      }, 2000);
    } catch (error) {
      alert(error.response?.data?.error || 'Error submitting claim');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPriorityColor = (score) => {
    if (score == null) return 'bg-gray-100 text-gray-800';
    const numScore = Number(score);
    if (numScore > 0.5) return 'bg-red-100 text-red-800';
    if (numScore > 0.3) return 'bg-orange-100 text-orange-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toasts */}
      <div className="fixed top-4 right-4 z-50 space-y-3">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded shadow px-4 py-3 text-sm text-white ${
            t.type === 'success' ? 'bg-green-600' : t.type === 'error' ? 'bg-red-600' : 'bg-blue-600'
          }`}>
            {t.message}
          </div>
        ))}
      </div>
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-800">Receiver Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={handleLogout}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* My Claims section */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-3">My Claims</h2>
          {myClaims.length === 0 ? (
            <div className="bg-white p-4 rounded border text-gray-500">No claims yet</div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Food</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">People</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Mode</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Claimed At</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {myClaims.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2 text-sm text-gray-900">{c.title}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{c.people_needed}</td>
                      <td className="px-4 py-2 text-sm text-gray-500 capitalize">{c.delivery_mode}</td>
                      <td className="px-4 py-2">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          c.status === 'requested' ? 'bg-yellow-100 text-yellow-800' :
                          c.status === 'assigned' ? 'bg-green-100 text-green-800' :
                          c.status === 'picked' ? 'bg-blue-100 text-blue-800' :
                          c.status === 'completed' ? 'bg-purple-100 text-purple-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {c.status === 'assigned' ? 'Accepted' : c.status === 'cancelled' ? 'Rejected' : c.status}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">{new Date(c.claimed_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">Available Food Items</h2>

        {items.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow-md text-center">
            <p className="text-gray-500">No food items available at the moment</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-semibold text-gray-800">{item.title}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(item.priority_score)}`}>
                      AI Priority: {item.priority_score != null ? Number(item.priority_score).toFixed(3) : 'N/A'}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4">{item.description || 'No description'}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Category:</span>
                      <span className="font-medium">{item.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Quantity:</span>
                      <span className="font-medium">{item.qty}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Hours Left:</span>
                      <span className={`font-medium ${item.hours_until_expiry < 6 ? 'text-red-600' : item.hours_until_expiry < 12 ? 'text-orange-600' : 'text-green-600'}`}>
                        {item.hours_until_expiry?.toFixed(1)} hrs
                      </span>
                    </div>
                    {item.claim_count > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Claims:</span>
                        <span className="font-medium text-purple-600">{item.claim_count}</span>
                      </div>
                    )}
                    {item.claim_window_remaining !== null && item.claim_window_remaining !== undefined && (
                      <div className="flex justify-between items-center bg-purple-50 p-2 rounded">
                        <span className="text-gray-700 font-medium">Claim Window:</span>
                        <span className={`font-bold text-lg ${item.claim_window_remaining <= 10 ? 'text-red-600 animate-pulse' : 'text-purple-600'}`}>
                          {formatCountdown(item.claim_window_remaining)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-500">Donor:</span>
                      <span className="font-medium">{item.donor_name}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleClaimClick(item)}
                    disabled={item.hours_until_expiry <= 0 || item.claim_window_expired}
                    className={`w-full py-2 px-4 rounded-lg transition duration-200 ${
                      item.hours_until_expiry <= 0 || item.claim_window_expired
                        ? 'bg-gray-400 text-gray-600 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {item.hours_until_expiry <= 0 
                      ? 'Expired' 
                      : item.claim_window_expired 
                        ? 'Window Closed' 
                        : 'Claim'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showClaimForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            {claimSuccess ? (
              <div className="text-center">
                <div className="text-green-600 text-4xl mb-4">✓</div>
                <h3 className="text-2xl font-semibold text-gray-800 mb-2">Claim Submitted!</h3>
                <p className="text-gray-600">Your claim has been submitted successfully.</p>
              </div>
            ) : (
              <>
                <h3 className="text-2xl font-semibold text-gray-800 mb-4">Claim Food Item</h3>
                <p className="text-gray-600 mb-4">{selectedItem?.title}</p>
                
                <form onSubmit={handleClaimSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Number of People</label>
                    <input
                      type="number"
                      min="1"
                      value={claimData.people_needed}
                      onChange={(e) => setClaimData({ ...claimData, people_needed: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Mode</label>
                    <select
                      value={claimData.delivery_mode}
                      onChange={(e) => setClaimData({ ...claimData, delivery_mode: e.target.value })}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="pickup">Pickup</option>
                      <option value="delivery">Delivery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Reason (Optional)</label>
                    <textarea
                      value={claimData.reason}
                      onChange={(e) => setClaimData({ ...claimData, reason: e.target.value })}
                      rows="3"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div className="flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setShowClaimForm(false)}
                      className="flex-1 bg-gray-300 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700"
                    >
                      Submit Claim
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceiverDashboard;

