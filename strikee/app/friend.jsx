import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, Image, TextInput, TouchableOpacity, Dimensions } from 'react-native';
import { getFirestore, collection, getDocs, setDoc, doc, getDoc, query, where } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { getAuth } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 30) / 2;

const UsersList = ({ navigation }) => {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [sentRequests, setSentRequests] = useState({});
  const [friendships, setFriendships] = useState({});
  const [loading, setLoading] = useState(true);
  const [fontsLoaded] = useFonts({
    'CustomFont': require('../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf'),
    'CustomFontBold': require('../assets/fonts/Quicksand/static/Quicksand-Bold.ttf'),
  });
  const router = useRouter();
  
  // Filter users based on search query - memoized to prevent recalculation on every render
  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    return users.filter(user => 
      user.name && user.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  // Get current user ID once on component mount
  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    if (user) {
      setCurrentUserId(user.uid);
    } else {
      const unsubscribe = auth.onAuthStateChanged((user) => {
        if (user) {
          setCurrentUserId(user.uid);
        }
      });
      return () => unsubscribe();
    }
  }, []);

  // Fetch all friendship data at once for the current user
  const fetchFriendships = useCallback(async (userId) => {
    try {
      const firestore = getFirestore();
      const friendshipsMap = {};
      
      // Get friendships where current user is first in the ID
      const friendsRef1 = collection(firestore, 'friends');
      const q1 = query(friendsRef1, where('__name__', '>=', `${userId}_`), where('__name__', '<', `${userId}_\uf8ff`));
      const snapshot1 = await getDocs(q1);
      
      snapshot1.forEach(doc => {
        const friendId = doc.id.split('_')[1];
        friendshipsMap[friendId] = true;
      });
      
      // Get friendships where current user is second in the ID
      const friendsRef2 = collection(firestore, 'friends');
      const snapshot2 = await getDocs(friendsRef2);
      
      snapshot2.forEach(doc => {
        const [user1, user2] = doc.id.split('_');
        if (user2 === userId) {
          friendshipsMap[user1] = true;
        }
      });
      
      return friendshipsMap;
    } catch (error) {
      console.error('Error fetching friendships:', error);
      return {};
    }
  }, []);

  // Fetch all sent friend requests at once
  const fetchSentRequests = useCallback(async (userId) => {
    try {
      const firestore = getFirestore();
      const requestsRef = collection(firestore, 'friendRequests');
      const q = query(requestsRef, where('sender', '==', userId));
      const snapshot = await getDocs(q);
      
      const sentRequestsMap = {};
      snapshot.forEach(doc => {
        const data = doc.data();
        sentRequestsMap[data.receiver] = true;
      });
      
      return sentRequestsMap;
    } catch (error) {
      console.error('Error fetching sent requests:', error);
      return {};
    }
  }, []);

  // Main data fetching function
  useEffect(() => {
    const fetchData = async () => {
      if (!currentUserId) return;
      
      try {
        setLoading(true);
        
        // Fetch all data in parallel
        const [friendshipsMap, sentRequestsMap, usersData] = await Promise.all([
          fetchFriendships(currentUserId),
          fetchSentRequests(currentUserId),
          fetchAllUsers()
        ]);
        
        setFriendships(friendshipsMap);
        setSentRequests(sentRequestsMap);
        
        // Filter out friends from users list
        const filteredUsersData = usersData.filter(user => 
          user.id !== currentUserId && !friendshipsMap[user.id]
        );
        
        setUsers(filteredUsersData);
        setLoading(false);
      } catch (error) {
        console.error('Error in fetchData:', error);
        setLoading(false);
      }
    };
    
    fetchData();
  }, [currentUserId, fetchFriendships, fetchSentRequests]);

  // Fetch all users
  const fetchAllUsers = async () => {
    try {
      const firestore = getFirestore();
      const usersRef = collection(firestore, 'users');
      const querySnapshot = await getDocs(usersRef);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const sendFriendRequest = async (userId) => {
    try {
      const firestore = getFirestore();
      const requestDocId = `${currentUserId}_${userId}`;
      const requestDoc = doc(firestore, 'friendRequests', requestDocId);

      await setDoc(requestDoc, {
        sender: currentUserId,
        receiver: userId,
        status: 'pending',
        timestamp: Date.now()
      });

      // Update local state
      setSentRequests(prev => ({...prev, [userId]: true}));
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  // Memoized render item function to prevent unnecessary re-renders
  const renderItem = useCallback(({ item }) => (
    <View style={styles.card}>
      <LinearGradient
        colors={['#1E1E1E', '#2A2A2A']}
        style={styles.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.avatarContainer}>
          <Image
           source={
            item.profilePicture
              ? { uri: item.profilePicture }
              : { uri: 'https://photosnow.org/wp-content/uploads/2023/12/no-dp32.jpg' }
          }
            style={styles.avatar}
            // Add a local default image
          />
        </View>
        <Text style={styles.name} numberOfLines={1}>{item.name || 'No Name'}</Text>
        {item.city && (
          <View style={styles.locationContainer}>
            <Ionicons name="location" size={12} color="#5AC8FA" />
            <Text style={styles.location} numberOfLines={1}>{item.city}</Text>
          </View>
        )}
        
        {sentRequests[item.id] ? (
          <View style={[styles.button, styles.sentButton]}>
            <Text style={styles.buttonText}>Request Sent</Text>
            <Ionicons name="checkmark" size={16} color="#5AC8FA" />
          </View>
        ) : (
          <TouchableOpacity 
            style={[styles.button, styles.addButton]} 
            onPress={() => sendFriendRequest(item.id)}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>Add Friend</Text>
            <Ionicons name="person-add" size={16} color="white" />
          </TouchableOpacity>
        )}
      </LinearGradient>
    </View>
  ), [sentRequests, sendFriendRequest]);
  
  // Memoize the flatlist key extractor
  const keyExtractor = useCallback((item) => item.id, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0A0A', '#121212']}
        style={styles.background}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color="#5AC8FA" />
          </TouchableOpacity>
          <Text style={styles.title}>Discover People</Text>
          <View style={styles.headerRightPlaceholder} />
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#5AC8FA" style={styles.searchIcon} />
          <TextInput
            style={styles.searchBar}
            placeholderTextColor="#6E767D"
            placeholder="Search by name..."
            value={searchQuery}
            onChangeText={handleSearch}
            clearButtonMode="while-editing"
          />
        </View>

        {loading ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Loading...</Text>
          </View>
        ) : filteredUsers.length > 0 ? (
          <FlatList
            data={filteredUsers}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            numColumns={2}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            initialNumToRender={8}
            maxToRenderPerBatch={10}
            windowSize={5}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="people" size={60} color="#2F3336" />
            <Text style={styles.emptyText}>No users found</Text>
            <Text style={styles.emptySubText}>
              {searchQuery ? 'Try a different search' : 'All users are already your friends'}
            </Text>
          </View>
        )}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  background: {
    flex: 1,
    paddingHorizontal: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    marginBottom: 10,
  },
  backButton: {
    padding: 5,
  },
  title: {
    color: 'white',
    fontSize: 22,
    fontFamily: 'CustomFontBold',
    textShadowColor: 'rgba(90, 200, 250, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerRightPlaceholder: {
    width: 34,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 25,
    paddingHorizontal: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    height: 45,
    color: 'white',
    fontFamily: 'CustomFont',
    fontSize: 16,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  listContent: {
    paddingBottom: 20,
  },
  card: {
    width: CARD_WIDTH,
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  cardGradient: {
    padding: 15,
    alignItems: 'center',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2A2A2A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#5AC8FA',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  name: {
    fontSize: 16,
    fontFamily: 'CustomFontBold',
    color: 'white',
    marginBottom: 5,
    maxWidth: '100%',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(90, 200, 250, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 15,
  },
  location: {
    fontSize: 12,
    color: '#5AC8FA',
    fontFamily: 'CustomFont',
    marginLeft: 4,
    maxWidth: CARD_WIDTH - 40,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    width: '100%',
  },
  addButton: {
    backgroundColor: '#FF7F50',
  },
  sentButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(90, 200, 250, 0.3)',
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'CustomFont',
    marginRight: 5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontFamily: 'CustomFontBold',
    fontSize: 18,
    color: '#fff',
    marginTop: 12,
  },
  emptySubText: {
    fontFamily: 'CustomFont',
    fontSize: 14,
    color: '#6E767D',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default UsersList;