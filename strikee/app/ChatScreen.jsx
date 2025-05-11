import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  FlatList,
  Dimensions,
  ActivityIndicator,
  Image,
  Animated,
  Keyboard,
  RefreshControl,
  Pressable,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp,
  getDocs,
  startAfter,
  updateDoc,
  doc,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { firestore } from "./firebase";
import { Ionicons, MaterialIcons, FontAwesome } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import FastImage from "react-native-fast-image";

const { width, height } = Dimensions.get("window");

// Memo-ized message bubble components for better performance
const MessageBubble = memo(({ message, isUser, timestamp }) => {
  // Animation for message appearance
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(isUser ? 50 : -50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate();
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Animated.View
      style={[
        styles.messageContainer,
        isUser ? styles.userMessageContainer : styles.otherMessageContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      <LinearGradient
        colors={
          isUser
            ? ["#FF69B4", "#FF1493"]
            : ["#2c2c2c", "#1a1a1a"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.messageBubble,
          isUser ? styles.userMessageBubble : styles.otherMessageBubble,
        ]}
      >
        {message.imageUrl && (
          <TouchableOpacity
            style={styles.imageContainer}
            activeOpacity={0.9}
          >
            <FastImage
              source={{ uri: message.imageUrl }}
              style={styles.messageImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        )}
        <Text style={styles.messageText}>{message.text}</Text>
        <Text style={styles.timeText}>{formatTime(timestamp)}</Text>
        {isUser && (
          <View style={styles.readIndicator}>
            <Ionicons
              name={message.read ? "checkmark-done" : "checkmark"}
              size={16}
              color={message.read ? "#00BFFF" : "white"}
            />
          </View>
        )}
      </LinearGradient>
    </Animated.View>
  );
});

// Empty state component
const EmptyChat = memo(() => (
  <View style={styles.emptyChatContainer}>
    <Ionicons name="chatbubble-ellipses-outline" size={70} color="#444" />
    <Text style={styles.emptyText}>No messages yet</Text>
    <Text style={styles.emptySubText}>Start the conversation!</Text>
  </View>
));

// Loading indicator component
const LoadingIndicator = memo(() => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="pink" />
  </View>
));

const ChatScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { friendId, friendName } = params;

  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [lastVisible, setLastVisible] = useState(null);
  const [typingStatus, setTypingStatus] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const flatListRef = useRef(null);
  const keyboardHeight = useRef(new Animated.Value(0)).current;
  const messagesPerPage = 20;
  const typingTimeout = useRef(null);

  // Load custom font
  const [fontsLoaded] = useFonts({
    CustomFont: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
  });

  // Set up keyboard listeners
  useEffect(() => {
    const keyboardWillShowListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      (e) => {
        setKeyboardVisible(true);
        Animated.timing(keyboardHeight, {
          toValue: e.endCoordinates.height,
          duration: 250,
          useNativeDriver: false,
        }).start();
      }
    );

    const keyboardWillHideListener = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => {
        setKeyboardVisible(false);
        Animated.timing(keyboardHeight, {
          toValue: 0,
          duration: 250,
          useNativeDriver: false,
        }).start();
      }
    );

    return () => {
      keyboardWillShowListener.remove();
      keyboardWillHideListener.remove();
    };
  }, []);

  // Get current user ID
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUserId(user.uid);
      } else {
        router.push("login");
      }
    });

    return () => unsubscribe();
  }, []);

  // Create or get chat ID
  const getChatId = useCallback(() => {
    if (!currentUserId || !friendId) return null;
    
    const sortedIds = [currentUserId, friendId].sort();
    return `${sortedIds[0]}_${sortedIds[1]}`;
  }, [currentUserId, friendId]);

  // Load initial messages and set up real-time listener
  useEffect(() => {
    if (!currentUserId || !friendId) return;

    const chatId = getChatId();
    if (!chatId) return;

    setLoading(true);

    const messagesRef = collection(firestore, "messages");
    const q = query(
      messagesRef,
      where("chatId", "==", chatId),
      orderBy("timestamp", "desc"),
      limit(messagesPerPage)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messageList = [];
      
      snapshot.forEach((doc) => {
        const messageData = doc.data();
        messageList.push({
          id: doc.id,
          ...messageData,
        });
        
        // Mark messages as read if they were sent by the friend
        if (messageData.senderId === friendId && !messageData.read) {
          updateDoc(doc.ref, { read: true });
        }
      });
      
      setMessages(messageList);
      
      if (snapshot.docs.length > 0) {
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      }
      
      setLoading(false);
      setRefreshing(false);
    }, (error) => {
      console.error("Error in messages snapshot: ", error);
      setLoading(false);
      setRefreshing(false);
    });

    // Listen for typing status
    const typingRef = doc(firestore, "typing", chatId);
    const typingUnsubscribe = onSnapshot(typingRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        if (data.userId === friendId && data.typing) {
          setTypingStatus(true);
        } else {
          setTypingStatus(false);
        }
      }
    });

    return () => {
      unsubscribe();
      typingUnsubscribe();
    };
  }, [currentUserId, friendId]);

  // Load more messages when scrolling up
  const loadMoreMessages = useCallback(async () => {
    if (!hasMoreMessages || loadingMore || !lastVisible || !currentUserId || !friendId) return;
    
    const chatId = getChatId();
    if (!chatId) return;

    setLoadingMore(true);
    
    try {
      const messagesRef = collection(firestore, "messages");
      const q = query(
        messagesRef,
        where("chatId", "==", chatId),
        orderBy("timestamp", "desc"),
        startAfter(lastVisible),
        limit(messagesPerPage)
      );
      
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        setHasMoreMessages(false);
      } else {
        const moreMessages = [];
        
        snapshot.forEach((doc) => {
          moreMessages.push({
            id: doc.id,
            ...doc.data(),
          });
        });
        
        setMessages((prevMessages) => [...prevMessages, ...moreMessages]);
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      }
    } catch (error) {
      console.error("Error loading more messages: ", error);
    } finally {
      setLoadingMore(false);
    }
  }, [currentUserId, friendId, lastVisible, hasMoreMessages, loadingMore]);

  // Handle refresh to load the latest messages
  const handleRefresh = useCallback(() => {
    if (loading) return;
    
    setRefreshing(true);
    setLastVisible(null);
    setHasMoreMessages(true);
    
    // The onSnapshot listener will handle refreshing the data
  }, [loading]);

  // Update typing status
  const updateTypingStatus = useCallback((isTyping) => {
    if (!currentUserId || !friendId) return;
    
    const chatId = getChatId();
    if (!chatId) return;
    
    const typingRef = doc(firestore, "typing", chatId);
    
    if (isTyping) {
      updateDoc(typingRef, {
        userId: currentUserId,
        typing: true,
      }).catch(() => {
        // If document doesn't exist yet, create it
        addDoc(collection(firestore, "typing"), {
          chatId,
          userId: currentUserId,
          typing: true,
        });
      });
      
      // Clear previous timeout
      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
      
      // Set timeout to stop typing indicator after 2 seconds
      typingTimeout.current = setTimeout(() => {
        updateDoc(typingRef, {
          userId: currentUserId,
          typing: false,
        }).catch(console.error);
      }, 2000);
    } else {
      updateDoc(typingRef, {
        userId: currentUserId,
        typing: false,
      }).catch(console.error);
    }
  }, [currentUserId, friendId]);

  // Handle text input changes
  const handleTextChange = useCallback((text) => {
    setMessageText(text);
    updateTypingStatus(text.length > 0);
  }, [updateTypingStatus]);

  // Send message
  const sendMessage = useCallback(async () => {
    if (!messageText.trim() || !currentUserId || !friendId) return;
    
    const chatId = getChatId();
    if (!chatId) return;
    
    try {
      const newMessage = {
        chatId,
        text: messageText.trim(),
        senderId: currentUserId,
        receiverId: friendId,
        timestamp: serverTimestamp(),
        read: false,
      };
      
      await addDoc(collection(firestore, "messages"), newMessage);
      setMessageText("");
      updateTypingStatus(false);
      
      // Scroll to bottom after sending
      if (flatListRef.current) {
        flatListRef.current.scrollToOffset({ offset: 0, animated: true });
      }
    } catch (error) {
      console.error("Error sending message: ", error);
    }
  }, [messageText, currentUserId, friendId, updateTypingStatus]);

  // Render message item
  const renderItem = useCallback(({ item }) => (
    <MessageBubble
      message={item}
      isUser={item.senderId === currentUserId}
      timestamp={item.timestamp}
    />
  ), [currentUserId]);

  // Message key extractor for FlatList
  const keyExtractor = useCallback((item) => item.id, []);

  // List header component
  const ListHeaderComponent = useCallback(() => {
    if (loadingMore) {
      return (
        <View style={styles.loadingMoreContainer}>
          <ActivityIndicator size="small" color="pink" />
        </View>
      );
    }
    return null;
  }, [loadingMore]);

  // Handle end reached for infinite scrolling
  const handleEndReached = useCallback(() => {
    if (!loadingMore && hasMoreMessages) {
      loadMoreMessages();
    }
  }, [loadingMore, hasMoreMessages, loadMoreMessages]);

  if (!fontsLoaded) {
    return <LoadingIndicator />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={["#1a1a1a", "#000000"]}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{friendName || "Chat"}</Text>
      </LinearGradient>

      {/* Messages List */}
      {loading ? (
        <LoadingIndicator />
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          inverted
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyChat />}
          ListHeaderComponent={ListHeaderComponent}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["pink"]}
              tintColor="pink"
            />
          }
          maintainVisibleContentPosition={{
            minIndexForVisible: 0,
            autoscrollToTopThreshold: 10,
          }}
        />
      )}

      {/* Typing indicator */}
      {typingStatus && (
        <View style={styles.typingContainer}>
          <Text style={styles.typingText}>{friendName} is typing...</Text>
        </View>
      )}

      {/* Message Input */}
      <Animated.View
        style={[
          styles.inputContainer,
          {
            paddingBottom: Platform.OS === 'ios' 
              ? keyboardHeight.interpolate({
                  inputRange: [0, 300],
                  outputRange: [Platform.OS === 'ios' ? 25 : 5, 5],
                  extrapolate: 'clamp',
                })
              : 5
          }
        ]}
      >
        <TouchableOpacity style={styles.attachButton}>
          <Ionicons name="image-outline" size={24} color="white" />
        </TouchableOpacity>
        
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#999"
          value={messageText}
          onChangeText={handleTextChange}
          multiline
        />
        
        <TouchableOpacity
          style={[
            styles.sendButton,
            !messageText.trim() && styles.sendButtonDisabled,
          ]}
          onPress={sendMessage}
          disabled={!messageText.trim()}
        >
          <Ionicons
            name="send"
            size={20}
            color={messageText.trim() ? "white" : "#666"}
          />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
    elevation: 5,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 22,
    color: "white",
    marginLeft: 10,
    fontFamily: "CustomFont",
  },
  messagesContainer: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  messageContainer: {
    marginVertical: 5,
    maxWidth: "80%",
  },
  userMessageContainer: {
    alignSelf: "flex-end",
  },
  otherMessageContainer: {
    alignSelf: "flex-start",
  },
  messageBubble: {
    borderRadius: 18,
    padding: 12,
    paddingBottom: 25,
    minWidth: 80,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  userMessageBubble: {
    borderTopRightRadius: 4,
  },
  otherMessageBubble: {
    borderTopLeftRadius: 4,
  },
  messageText: {
    color: "white",
    fontSize: 16,
    fontFamily: "CustomFont",
  },
  timeText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 11,
    position: "absolute",
    bottom: 5,
    right: 10,
    fontFamily: "CustomFont",
  },
  readIndicator: {
    position: "absolute",
    bottom: 5,
    right: 55,
  },
  imageContainer: {
    marginBottom: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  messageImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#333",
    backgroundColor: "#111",
  },
  input: {
    flex: 1,
    backgroundColor: "#333",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: "white",
    fontSize: 16,
    maxHeight: 100,
    fontFamily: "CustomFont",
  },
  attachButton: {
    padding: 10,
    marginRight: 5,
  },
  sendButton: {
    backgroundColor: "pink",
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  sendButtonDisabled: {
    backgroundColor: "#333",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingMoreContainer: {
    padding: 10,
    alignItems: "center",
  },
  emptyChatContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    minHeight: height * 0.6,
  },
  emptyText: {
    color: "#666",
    fontSize: 18,
    marginTop: 10,
    fontFamily: "CustomFont",
  },
  emptySubText: {
    color: "#444",
    fontSize: 14,
    marginTop: 5,
    fontFamily: "CustomFont",
  },
  typingContainer: {
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  typingText: {
    color: "#999",
    fontSize: 12,
    fontStyle: "italic",
    fontFamily: "CustomFont",
  },
});

export default ChatScreen;

