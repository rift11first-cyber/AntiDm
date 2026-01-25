// MessageForm.jsx - Clean Single Page Design
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import './MessageForm.css';

function MessageForm() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
 
    message: '',
  
  });

  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) {
        navigate('/');
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
          setUser({ id: userDoc.id, ...userDoc.data() });
        } else {
          alert('User not found');
          navigate('/');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        alert('Failed to load user details');
        navigate('/');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, [userId, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      await addDoc(collection(db, 'messages'), {
        toUserId: userId,
        toUserName: user?.name,
        fromName: formData.name.trim(),
        fromEmail: formData.email.trim(),
       
        message: formData.message.trim(),
        timestamp: serverTimestamp(),
        status: 'sent',
        read: false
      });

      alert('Message sent successfully!');
      setFormData({
        name: '',
        email: '',
        
        message: '',
       
      });
      navigate('/');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="message-form-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p style={{ color: '#5f6368', fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Loading...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="message-form-page">
     
     

      <div className="message-form-wrapper">
        
        <div className="recipient-card">
          <div className="recipient-header">
            <div className="avatar-container">
              <div className="recipient-avatar-large">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            </div>
            <h2 className="recipient-name-large">{user?.name || 'User'}</h2>
            {user?.email && (
              <p className="recipient-email-compact">{user.bio}</p>
            )}
          </div>

          <div className="domain-section">
            {user?.domain && (
              <div className="domain-tag">
                {user.domain}
              </div>
            )}

            {user?.interestedDomains && user.interestedDomains.length > 0 && (
              <>
                <label className="interests-label-compact">Interested In</label>
                <div className="domain-badges-grid">
                  {user.interestedDomains.map((domain, index) => (
                    <div key={index} className="domain-badge">
                      {domain}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Form */}
        <div className="form-card">
          <div className="form-header">
            <h2 className="form-title">Send Message</h2>
            <p className="form-subtitle">
              Fill in your details to connect with {user?.name || 'the user'}.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group-clean">
                <label htmlFor="name" className="form-label-clean">
                  Name <span className="required-star">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="input-clean"
                  placeholder="Your name"
                  required
                />
              </div>

              <div className="form-group-clean">
                <label htmlFor="email" className="form-label-clean">
                  Email <span className="required-star">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="input-clean"
                  placeholder="your@email.com"
                  required
                />
              </div>
              <div className="form-group-clean full-width">
                <label htmlFor="message" className="form-label-clean">
                  Message <span className="required-star">*</span>
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder={`Hi ${user?.name}, I'd like to connect... and make the message is clean`}
                  className="textarea-clean"
                  required
                />
              </div>
              
              <button
                type="submit"
                className="submit-button-clean"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="sending-spinner"></span>
                    Sending...
                  </>
                ) : (
                  'Send Message'
                )}
              </button>
            </div>
          


            
          </form>
        </div>
      </div>
    </div>
  );
}

export default MessageForm;