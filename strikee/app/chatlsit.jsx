import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  Dimensions,
  StatusBar,
  ActivityIndicator
} from "react-native";
import { useRouter } from "expo-router";
import Icon from "react-native-vector-icons/Ionicons";
import LottieView from "lottie-react-native";
import { useFonts } from "expo-font";
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  orderBy,
  limit
} from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { BlurView } from "expo-blur";

const { width, height } = Dimensions.get("window");

const ChatScreen = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [userDetails, setUserDetails] = useState(null);
  const [friendDetails, setFriendDetails] = useState([]);
  const [filteredFriends, setFilteredFriends] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);

  // Fetch current user's ID from Firebase Auth when the component loads
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUserId(user.uid);
      } else {
        setCurrentUserId(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Function to fetch friends from Firestore
  const fetchFriends = async () => {
    setIsLoading(true);
    if (currentUserId) {
      try {
        const firestore = getFirestore();
        const friendsRef = collection(firestore, "friends");
        const querySnapshot = await getDocs(friendsRef);

        const friends = [];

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
            friends.push({
              id: friendId,
              lastMessage: friendData.lastMessage || "No messages yet",
              lastMessageTime: friendData.lastMessageTime || null,
            });
          }
        });

        // Fetch user details for each friend
        await fetchUserDetails(friends);
      } catch (error) {
        console.error("Error fetching friends:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Function to fetch user details for each friend
  const fetchUserDetails = async (friends) => {
    const firestore = getFirestore();
    const usersRef = collection(firestore, "users");
    const users = [];

    // Fetching details for each friend
    for (let friend of friends) {
      try {
        const userDoc = await getDoc(doc(usersRef, friend.id));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          users.push({
            id: friend.id,
            name: userData.name || "Unknown User",
            image: userData.image || null,
            city: userData.city || "Unknown Location",
            lastSeen: userData.lastSeen || null,
            lastMessage: friend.lastMessage,
            lastMessageTime: friend.lastMessageTime,
            online: userData.online || false,
          });
        }
      } catch (error) {
        console.error(`Error fetching details for user ${friend.id}:`, error);
      }
    }

    setFriendDetails(users);
    setFilteredFriends(users);
  };

  // Search functionality
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredFriends(friendDetails);
    } else {
      const filtered = friendDetails.filter(friend => 
        friend.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredFriends(filtered);
    }
  }, [searchQuery, friendDetails]);

  // Fetch friends when currentUserId is set
  useEffect(() => {
    if (currentUserId) {
      fetchFriends();
    }
  }, [currentUserId]);

  // Format time for chat list
  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const isToday = date.getDate() === now.getDate() && 
                    date.getMonth() === now.getMonth() && 
                    date.getFullYear() === now.getFullYear();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  // Render the list item for each friend
  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.chatItem}
      activeOpacity={0.7}
      onPress={() =>
        router.push({
          pathname: "chatm",
          params: { friendName: item.name, friendId: item.id },
        })
      }
    >
      <View style={styles.avatarContainer}>
        <Image
          source={{
            uri: item.image || "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
          }}
          style={styles.avatar}
        />
        {item.online && <View style={styles.onlineIndicator} />}
      </View>

      <View style={styles.chatDetails}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.time}>{formatTime(item.lastMessageTime)}</Text>
        </View>
        <View style={styles.messageRow}>
          <Text 
            style={styles.lastMessage} 
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.lastMessage}
          </Text>
          <Icon name="chevron-forward" size={16} color="#aaa" />
        </View>
      </View>
    </TouchableOpacity>
  );

  const [fontsLoaded] = useFonts({
    Cus: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    cus1: require("../assets/fonts/Quicksand/static/Quicksand-Bold.ttf"),
  });

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <LottieView
        source={require("../assets/animations/chat.json")}
        autoPlay
        loop
        style={styles.emptyAnimation}
      />
      <Text style={styles.emptyText}>No conversations yet</Text>
      <TouchableOpacity 
        style={styles.startChatButton}
        onPress={() => router.push("friend")}
      >
        <Text style={styles.startChatButtonText}>Start a new chat</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.listHeader}>
      <Text style={styles.sectionTitle}>Recent Conversations</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.headerContainer}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Icon name="arrow-back" size={width * 0.06} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chats</Text>
        <TouchableOpacity style={styles.iconButton}>
          <Icon name="create-outline" size={width * 0.06} color="white" />
        </TouchableOpacity>
      </View>
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Icon name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations"
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Icon name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>
     
      {/* Chat List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#5856D6" />
        </View>
      ) : (
        <FlatList
          data={filteredFriends}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.chatList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderEmptyComponent}
          ListHeaderComponent={filteredFriends.length > 0 ? renderHeader : null}
          refreshing={isLoading}
          onRefresh={fetchFriends}
        />
      )}
      
  
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0D1117",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0D1117",
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.04,
    paddingTop: height * 0.02,
    backgroundColor: "#161B22",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: width * 0.06,
    fontFamily: "cus1",
    color: "white",
  },
  iconButton: {
    padding: 8,
  },
  searchContainer: {
    paddingHorizontal: width * 0.04,
    paddingVertical: height * 0.015,
    backgroundColor: "#161B22",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#21262D",
    borderRadius: 12,
    paddingHorizontal: width * 0.03,
    height: height * 0.05,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    color: "white",
    fontFamily: "Cus",
    fontSize: width * 0.04,
  },
  listHeader: {
    paddingHorizontal: width * 0.04,
    paddingVertical: height * 0.01,
  },
  sectionTitle: {
    fontSize: width * 0.045,
    fontFamily: "cus1",
    color: "#58A6FF",
    marginBottom: 8,
  },
  chatList: {
    paddingBottom: height * 0.1,
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: height * 0.018,
    backgroundColor: "#21262D",
    marginBottom: height * 0.01,
    borderRadius: 14,
    marginHorizontal: width * 0.04,
  },
  avatarContainer: {
    position: "relative",
  },
  avatar: {
    width: width * 0.12,
    height: width * 0.12,
    borderRadius: width * 0.06,
    marginRight: width * 0.04,
    borderWidth: 1,
    borderColor: "#30363D",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 0,
    right: width * 0.04,
    width: width * 0.025,
    height: width * 0.025,
    borderRadius: width * 0.0125,
    backgroundColor: "#3FB950",
    borderWidth: 1,
    borderColor: "#21262D",
  },
  chatDetails: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: height * 0.005,
  },
  name: {
    fontSize: width * 0.042,
    fontFamily: "cus1",
    color: "white",
    flex: 1,
  },
  time: {
    fontSize: width * 0.03,
    color: "#8B949E",
    fontFamily: "Cus",
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lastMessage: {
    fontSize: width * 0.035,
    color: "#8B949E",
    fontFamily: "Cus",
    flex: 1,
    marginRight: 4,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: height * 0.1,
  },
  emptyAnimation: {
    width: width * 0.7,
    height: width * 0.7,
  },
  emptyText: {
    color: "#8B949E",
    fontSize: width * 0.045,
    fontFamily: "cus1",
    marginTop: height * 0.02,
    marginBottom: height * 0.03,
  },
  startChatButton: {
    backgroundColor: "#238636",
    paddingVertical: height * 0.015,
    paddingHorizontal: width * 0.08,
    borderRadius: 12,
  },
  startChatButtonText: {
    color: "white",
    fontFamily: "cus1",
    fontSize: width * 0.04,
  },
  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.08,
    backgroundColor: "#161B22",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#30363D",
  },
  navItem: {
    alignItems: "center",
    justifyContent: "center",
  },
  navText: {
    color: "#8B949E",
    fontSize: width * 0.03,
    marginTop: 4,
    fontFamily: "Cus",
  },
  activeNavText: {
    color: "#5856D6",
    fontFamily: "cus1",
  },
});

export default ChatScreen;