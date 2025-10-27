import { useState } from 'react';
import ReferralForm from '../components/ReferralForm';
import ReferralTracker from '../components/ReferralTracker';
import FriendSearch from '../components/FriendSearch';
import FriendRequests from '../components/FriendRequests';
import FriendsList from '../components/FriendsList';

interface FCFriendsProps {
  isPopup?: boolean;
}

const FCFriends = ({ isPopup = true }: FCFriendsProps) => {
  const [activeTab, setActiveTab] = useState<'refer' | 'friends'>('refer');
  const [showReferralForm, setShowReferralForm] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header without Logo - Hidden in popup mode */}
        {!isPopup && (
          <div className="mb-8">
            <div>
              <h1 className="text-4xl font-bold mb-2">FC Friends</h1>
              <p className="text-gray-400">Connect with fellow Fight Club members and refer new fighters</p>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex gap-4 mb-8 border-b border-gray-700">
          <button
            onClick={() => setActiveTab('refer')}
            className={`px-6 py-3 font-semibold transition-all ${
              activeTab === 'refer'
                ? 'text-white border-b-2 border-red-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Refer Friends
          </button>
          <button
            onClick={() => setActiveTab('friends')}
            className={`px-6 py-3 font-semibold transition-all ${
              activeTab === 'friends'
                ? 'text-white border-b-2 border-red-500'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Your FC Friends
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'refer' ? (
          <div className="space-y-6">
            {/* Refer Friends Section */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-6">
              <h2 className="text-2xl font-bold mb-4">Refer a Friend</h2>
              <p className="text-gray-400 mb-6">
                Think someone would love Fight Club SA? Refer them and they'll get their joining month free
                plus their first sessions as 1-on-1 personal training!
              </p>
              <button
                onClick={() => setShowReferralForm(true)}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-200 shadow-lg hover:shadow-red-500/50"
              >
                Send Referral
              </button>
            </div>

            {/* Referral Tracker */}
            <ReferralTracker />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Friend Search */}
            <FriendSearch onRequestSent={() => {
              // Optionally refresh friend requests
            }} />

            {/* Friend Requests */}
            <FriendRequests />

            {/* Friends List */}
            <FriendsList />
          </div>
        )}
      </div>

      {/* Referral Form Modal */}
      <ReferralForm
        isOpen={showReferralForm}
        onClose={() => setShowReferralForm(false)}
        onSuccess={() => {
          // Optionally refresh referral tracker
        }}
      />
    </div>
  );
};

export default FCFriends;
