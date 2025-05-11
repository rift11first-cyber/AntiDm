import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
} from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "firebase/auth";
import { useRouter } from "expo-router";
import { LinearGradient } from 'expo-linear-gradient';

const DEFAULT_AVATAR = "https://photosnow.org/wp-content/uploads/2024/04/no-dp_15.jpg";

const FriendRequestPage = () => {
  const router = useRouter();
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeTab, setActiveTab] = useState("requests");
  const [userDetails, setUserDetails] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUserId(user.uid);
      } else {
        setCurrentUserId(null);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUserId) {
      fetchRequests();
    }
  }, [currentUserId]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const firestore = getFirestore();
      const friendRequestsRef = collection(firestore, "friendRequests");
      const querySnapshot = await getDocs(friendRequestsRef);

      const received = [];
      const sent = [];

      querySnapshot.forEach((doc) => {
        const requestData = doc.data();
        if (
          requestData.receiver === currentUserId &&
          requestData.status === "pending"
        ) {
          received.push({ id: doc.id, ...requestData });
        }
        if (
          requestData.sender === currentUserId &&
          requestData.status === "pending"
        ) {
          sent.push({ id: doc.id, ...requestData });
        }
      });

      setReceivedRequests(received);
      setSentRequests(sent);

      const userIds = [
        ...new Set([
          ...received.map((req) => req.sender),
          ...sent.map((req) => req.receiver),
        ]),
      ];

      fetchUserDetails(userIds);
    } catch (error) {
      Alert.alert("Error", "Failed to fetch friend requests.");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDetails = useCallback(async (userIds) => {
    try {
      const firestore = getFirestore();
      const usersCollection = collection(firestore, "users");
      const userDetailsPromises = userIds.map((userId) =>
        getDoc(doc(usersCollection, userId))
      );

      const userDetailsSnapshots = await Promise.all(userDetailsPromises);
      const details = {};

      userDetailsSnapshots.forEach((snapshot) => {
        if (snapshot.exists()) {
          details[snapshot.id] = snapshot.data();
        }
      });

      setUserDetails(details);
    } catch (error) {
      Alert.alert("Error", "Failed to fetch user details.");
    }
  }, []);

  const acceptFriendRequest = async (requestId) => {
    try {
      const firestore = getFirestore();
      const requestDoc = doc(firestore, "friendRequests", requestId);
      const requestSnap = await getDoc(requestDoc);

      if (requestSnap.exists()) {
        const requestData = requestSnap.data();
        const friendId =
          requestData.sender === currentUserId
            ? requestData.receiver
            : requestData.sender;

        await updateDoc(requestDoc, { status: "accepted" });

        const friendsRef = collection(firestore, "friends");
        await setDoc(doc(friendsRef, requestId), {
          user1: currentUserId,
          user2: friendId,
        });

        setReceivedRequests(
          receivedRequests.filter((req) => req.id !== requestId)
        );
        Alert.alert("Success", "Friend request accepted!");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to accept friend request.");
    }
  };

  const fetchFriends = async () => {
    try {
      setLoading(true);
      if (currentUserId) {
        const firestore = getFirestore();
        const friendsRef = collection(firestore, "friends");
        const querySnapshot = await getDocs(friendsRef);

        const friendIds = [];

        querySnapshot.forEach((doc) => {
          const friendData = doc.data();
          if (
            friendData.user1 === currentUserId ||
            friendData.user2 === currentUserId
          ) {
            const friendId =
              friendData.user1 === currentUserId
                ? friendData.user2
                : friendData.user1;
            friendIds.push(friendId);
          }
        });

        fetchUserDetails(friendIds);
        setFriends(friendIds);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch friends.");
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    const userId = activeTab === "requests" ? item.sender : item;
    const user = userDetails[userId] || {};
    
    return (
      <View style={styles.card}>
        <View style={styles.userInfo}>
          <Image
            source={{ uri: user.profilePicture || DEFAULT_AVATAR }}
            style={styles.avatar}
          />
          <View style={styles.userText}>
            <Text style={styles.name}>{user.name || "Unknown User"}</Text>
            {user.city && (
              <View style={styles.locationContainer}>
                <Ionicons name="location" size={14} color="#5AC8FA" />
                <Text style={styles.location}>{user.city}</Text>
              </View>
            )}
          </View>
        </View>
        
        {activeTab === "requests" && (
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => acceptFriendRequest(item.id)}
            activeOpacity={0.7}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
            <Ionicons name="checkmark" size={18} color="white" />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <LinearGradient
      colors={['#0A0A0A', '#121212']}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#5AC8FA" />
        </TouchableOpacity>
        <Text style={styles.title}>Friends</Text>
        <View style={styles.headerRightPlaceholder} />
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "requests" && styles.activeTab]}
          onPress={() => setActiveTab("requests")}
          activeOpacity={0.7}
        >
          <Text style={styles.tabText}>
            Requests {receivedRequests.length > 0 && (
              <Text style={styles.badge}>{receivedRequests.length}</Text>
            )}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "friends" && styles.activeTab]}
          onPress={() => {
            setActiveTab("friends");
            fetchFriends();
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.tabText}>Friends</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF7F50" />
        </View>
      ) : (
        <FlatList
          data={activeTab === "requests" ? receivedRequests : friends}
          renderItem={renderItem}
          keyExtractor={(item) => item.id || item}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons 
                name={activeTab === "requests" ? "person-add" : "people"} 
                size={60} 
                color="#2F3336" 
              />
              <Text style={styles.emptyText}>
                {activeTab === "requests" 
                  ? "No pending requests" 
                  : "Your friends will appear here"}
              </Text>
            </View>
          }
        />
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  backButton: {
    padding: 5,
  },
  title: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    textShadowColor: 'rgba(90, 200, 250, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  headerRightPlaceholder: {
    width: 34,
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 15,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 5,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#2A2A2A',
  },
  tabText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: '#FF7F50',
    color: 'white',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 12,
    overflow: 'hidden',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    marginTop: 50,
  },
  emptyText: {
    color: '#6E767D',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  userText: {
    flex: 1,
  },
  name: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(90, 200, 250, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  location: {
    fontSize: 12,
    color: '#5AC8FA',
    marginLeft: 4,
  },
  acceptButton: {
    backgroundColor: '#FF7F50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 5,
  },
});

export default FriendRequestPage;