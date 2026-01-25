import { useState, useEffect } from 'react'
import './App.css'
import { useNavigate } from 'react-router-dom'
import { 
  getFirestore, 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore'
import { initializeApp } from 'firebase/app'

// Import your logo
import logo from './assets/logo.png';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBpu0sbUr-R67A70Q3-ZjL5ydpHoQ8GrRM",
  authDomain: "dmit-c0909.firebaseapp.com",
  projectId: "dmit-c0909",
  storageBucket: "dmit-c0909.firebasestorage.app",
  messagingSenderId: "550011415715",
  appId: "1:550011415715:web:cfae4c2341041dacae6316",
  measurementId: "G-GT4LTLX6PX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

function App() {
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true)
      setError(null)
      
      try {
        // Get reference to the users collection
        const usersCollection = collection(db, 'users')
        
        // Create a query (optional: you can add ordering or filtering here)
        // Example: const q = query(usersCollection, orderBy('name'))
        const q = query(usersCollection)
        
        // Execute the query
        const querySnapshot = await getDocs(q)
        
        // Map Firestore documents to user objects
        const usersData = []
        querySnapshot.forEach((doc) => {
          const userData = doc.data()
          usersData.push({
            id: doc.id,
            ...userData
          })
        })
        
        console.log('Fetched users from Firebase:', usersData.length)
        setUsers(usersData)
        setFilteredUsers(usersData)
        setIsLoading(false)
        
      } catch (error) {
        console.error('Error fetching users from Firebase:', error)
        setError(`Failed to load users: ${error.message}`)
        setIsLoading(false)
      }
    }
    
    fetchUsers()
  }, [])

  // Filter users based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = users.filter(user => {
        // Safely check each property since they come from Firebase
        const nameMatch = user.name?.toLowerCase().includes(query) || false
        const domainMatch = user.domain?.toLowerCase().includes(query) || false
        const emailMatch = user.email?.toLowerCase().includes(query) || false
        
        // Check array properties
        const interestsMatch = Array.isArray(user.interests) 
          ? user.interests.some(interest => 
              interest?.toLowerCase().includes(query)
            )
          : false
        
        const interestedDomainsMatch = Array.isArray(user.interestedDomains)
          ? user.interestedDomains.some(domain => 
              domain?.toLowerCase().includes(query)
            )
          : false
        
        return nameMatch || domainMatch || emailMatch || interestsMatch || interestedDomainsMatch
      })
      setFilteredUsers(filtered)
    }
  }, [searchQuery, users])

  const handleSearch = (e) => {
    e.preventDefault()
    console.log('Searching for:', searchQuery)
  }

  const handleMessage = (userId, userName) => {
    // Navigate to the message form page with userId as parameter
    navigate(`/message/${userId}?name=${encodeURIComponent(userName)}`);
  };

  // Function to get color class based on interested domain
  const getInterestedDomainClass = (domain) => {
    switch(domain) {
      case 'Startup Pitching':
        return 'domain-startup';
      case 'Investment Opportunity':
        return 'domain-investment';
      case 'Strategic Partnership':
        return 'domain-partnership';
      case 'Business Inquiry':
        return 'domain-business';
      case 'Project Collaboration':
        return 'domain-collaboration';
      case 'General Feedback':
        return 'domain-feedback';
      case 'Product Suggestion':
        return 'domain-product';
      case 'Hiring & Careers':
        return 'domain-careers';
      case 'Speaking & Events':
        return 'domain-speaking';
      case 'Media & Press':
        return 'domain-media';
      case 'Mentorship Request':
        return 'domain-mentorship';
      case 'Consulting & Advice':
        return 'domain-consulting';
      case 'Brand Sponsorship':
        return 'domain-sponsorship';
      case 'Networking':
        return 'domain-networking';
      case 'Questions / Help':
        return 'domain-questions';
      case 'Just Saying Hi':
        return 'domain-greeting';
      case 'Testimonials':
        return 'domain-testimonials';
      case 'Bug Reports':
        return 'domain-bug';
      case 'Feature Request':
        return 'domain-feature';
      case 'Other':
        return 'domain-other';
      default:
        return 'domain-other';
    }
  };

  const domains = [
    'Startup Pitching',
    'Investment Opportunity',
    'Strategic Partnership',
    'Business Inquiry',
    'Project Collaboration',
    'General Feedback',
    'Product Suggestion',
    'Hiring & Careers',
    'Speaking & Events',
    'Media & Press',
    'Mentorship Request',
    'Consulting & Advice',
    'Brand Sponsorship',
    'Networking',
    'Questions / Help',
    'Just Saying Hi',
    'Testimonials',
    'Bug Reports',
    'Feature Request',
    'Other'
  ];

  // Function to format Firestore timestamp to readable date
  const formatDate = (timestamp) => {
    if (!timestamp) return ''
    
    // If it's a Firestore timestamp
    if (timestamp.toDate) {
      return timestamp.toDate().toLocaleDateString()
    }
    
    // If it's already a Date object or string
    return new Date(timestamp).toLocaleDateString()
  }

  // Function to get initials for avatar
  const getInitials = (name) => {
    if (!name) return 'U'
    return name.charAt(0).toUpperCase()
  }

  // Function to get shortened bio/description
  const getShortBio = (user) => {
    if (user.bio) return user.bio
    
    // Create a dynamic bio based on user data
    const parts = []
    if (user.domain) parts.push(`Works in ${user.domain}`)
    if (user.interests && user.interests.length > 0) {
      parts.push(`Interested in ${user.interests.slice(0, 2).join(', ')}`)
    }
    
    return parts.join('. ') + '.'
  }

  // Function to generate random stats (for demo purposes)
  const generateRandomStats = (userId) => {
    // Use userId to generate deterministic random numbers
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    
    return {
      followers: Math.floor((hash % 100) + 5) + 'k',
      posts: Math.floor((hash % 50) + 10),
      rating: (Math.floor((hash % 20) + 30) / 10).toFixed(1)
    }
  }

  return (
    <div className="app-container">
      {/* Header with Logo */}
      <header className="app-header">
        <div className="logo-container">
          <img 
            src={logo} 
            alt="Logo" 
            className="app-logo"
            onClick={() => navigate('/')} // Optional: make logo clickable to go home
          />
        </div>
      </header>

      <main className="main-content">
        <h1 className="main-title lavishly-yours-regular">
          DMs that <span className="dont-blue">don't</span> get missed.
        </h1>
        <p className="subtitle">
          Connect with confidence. Every message matters.
        </p>
        
        {/* Search Box */}
        <form className="search-container" onSubmit={handleSearch}>
          <div className="search-box">
            <input
              type="text"
              className="search-input"
              placeholder="Search by name, domain, interests, or reason for connecting..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="search-button">
              <svg 
                className="search-icon" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth="2" 
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          </div>
        </form>

        {/* Users Cards Grid */}
        {isLoading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading users ...</p>
          </div>
        ) : error ? (
          <div className="error-container">
            <p className="error-message">{error}</p>
            <button 
              className="retry-button"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        ) : filteredUsers.length > 0 ? (
          <div className="users-grid">
            {filteredUsers.map((user) => {
              const stats = generateRandomStats(user.id)
              
              return (
                <div key={user.id} className="profile-card">
                  <div className="profile-image">
                    <div className="avatar-circle">
                      {getInitials(user.name)}
                    </div>
                  </div>
                  <div className="profile-info">
                    <p className="profile-name">{user.name || 'Anonymous User'}</p>
                  
                    <div className="profile-bio">
                      {getShortBio(user)}
                    </div>
                    
                    {/* Display Interested Domains */}
                    {user.interestedDomains && user.interestedDomains.length > 0 && (
                      <div className="interested-domains-section">
                        <div className="interested-domains-tags">
                          {user.interestedDomains.slice(0, 2).map((domain, index) => (
                            <span 
                              key={index} 
                              className={`interested-domain-tag ${getInterestedDomainClass(domain)}`}
                            >
                              {domain}
                            </span>
                          ))}
                          {user.interestedDomains.length > 2 && (
                            <span className="interested-domain-tag-more">
                              +{user.interestedDomains.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {/* Display Regular Interests */}
                    {user.interests && user.interests.length > 0 && (
                      <div className="user-interests">
                        <div className="interests-tags">
                          {user.interests.slice(0, 3).map((interest, index) => (
                            <span key={index} className="interest-tag">
                              {interest}
                            </span>
                          ))}
                          {user.interests.length > 3 && (
                            <span className="interest-tag-more">
                              +{user.interests.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <button 
                    className="cta-button"
                    onClick={() => handleMessage(user.id, user.name)}
                  >
                    Message
                  </button>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="no-results">
            <svg 
              className="no-results-icon"
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth="2" 
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p>No users found matching "{searchQuery}"</p>
            {users.length > 0 && (
              <button 
                className="clear-search-button"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export default App