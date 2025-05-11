import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  FlatList,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Dimensions,
  Vibration,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useFonts } from 'expo-font';
import { useLocalSearchParams } from 'expo-router';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  onSnapshot,
  addDoc,
  orderBy,
  limit,
  query,
  where,
  getDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  format,
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  isToday,
  isYesterday,
  isThisWeek,
} from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import LottieView from 'lottie-react-native';
import * as Notifications from 'expo-notifications';
import Modal from 'react-native-modal';

// Device dimensions
const { width, height } = Dimensions.get('window');

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Dark theme color palette with light blue accents
const colors = {
  primary: '#4FC3F7',
  primaryDark: '#0288D1',
  secondary: '#03DAC6',
  background: '#121212',
  cardBackground: '#1E1E1E',
  textPrimary: '#E0E0E0',
  textSecondary: '#9E9E9E',
  textLight: '#616161',
  error: '#CF6679',
  success: '#81C784',
  warning: '#FFD54F',
  divider: '#333333',
  inputBackground: '#2D2D2D',
  shadow: '#000000',
  myMessage: '#0D47A1',
  otherMessage: '#2D2D2D',
  myMessageText: '#FFFFFF',
  otherMessageText: '#E0E0E0',
  link: '#4FC3F7',
  headerBackground: '#1E1E1E',
  modalBackground: 'rgba(0, 0, 0, 0.7)',
  transparent: 'transparent',
  vibrationBubble: '#4A148C',
  subtleBorder: '#333333',
  typingIndicator: 'rgba(79, 195, 247, 0.2)',
};

// Vibration patterns with animations
const vibrationPatterns = [
  {
    id: 1,
    name: "Philia",
    animation: require("../assets/animations/Animation - 1740152308767.json"),
    pattern: [1000, 500, 1000],
    color: "#4FC3F7"
  },
  {
    id: 2,
    name: "Love You",
    animation: require("../assets/animations/love.json"),
    pattern: [300, 300, 300, 1500, 300, 300, 300, 1500, 300, 300, 300],
    color: "#4FC3F7"
  },
  {
    id: 3,
    name: "Excited",
    animation: require("../assets/animations/exit.json"),
    pattern: [200, 200, 200, 200, 200],
    color: "#4FC3F7"
  },
  {
    id: 4,
    name: "Miss You",
    animation: require("../assets/animations/missyou.json"),
    pattern: [1000, 1000, 800, 1200, 500],
    color: "#4FC3F7"
  },
  {
    id: 5,
    name: "What?",
    animation: require("../assets/animations/Eyesup.json"),
    pattern: [200, 200, 500, 1000],
    color: "#4FC3F7"
  },
  {
    id: 6,
    name: "Cry",
    animation: require("../assets/animations/cry.json"),
    pattern: [1000, 300, 1000, 1000, 1000],
    color: "#4FC3F7"
  },
  {
    id: 7,
    name: "Wink",
    animation: require("../assets/animations/wink.json"),
    pattern: [300, 500, 300, 1000, 600],
    color: "#4FC3F7"
  },
];

// Get vibration pattern by ID
const getPatternById = (id) => {
  return vibrationPatterns.find(pattern => pattern.id === id) || null;
};

// Format message timestamp
const formatMessageTime = (date) => {
  if (!date) return "";
  
  if (isToday(date)) {
    return format(date, "h:mm a");
  } else if (isYesterday(date)) {
    return `Yesterday, ${format(date, "h:mm a")}`;
  } else if (isThisWeek(date)) {
    return format(date, "EEE, h:mm a");
  } else {
    return format(date, "MMM d, h:mm a");
  }
};

// Calculate time remaining
const calculateTimeRemaining = (targetDate) => {
  if (!targetDate) return { text: "Not set", isExpired: false };
  
  const now = new Date();
  const diffInDays = differenceInDays(targetDate, now);
  const diffInHours = differenceInHours(targetDate, now) % 24;
  const diffInMinutes = differenceInMinutes(targetDate, now) % 60;

  const isExpired = diffInDays <= 0 && diffInHours <= 0 && diffInMinutes <= 0;
  
  if (isExpired) {
    return { text: "Time's up!", isExpired: true };
  }
  
  const formattedHours = String(diffInHours).padStart(2, '0');
  const formattedMinutes = String(diffInMinutes).padStart(2, '0');
  
  return {
    days: diffInDays,
    hours: diffInHours,
    minutes: diffInMinutes,
    text: `${diffInDays}d ${formattedHours}h ${formattedMinutes}m`,
    isExpired: false
  };
};

// MessageBubble component
const MessageBubble = memo(({ item, isMyMessage }) => {
  const vibrationPattern = item.animationId ? getPatternById(item.animationId) : null;
  const formattedTime = formatMessageTime(item.createdAt);
  
  const handleLongPress = () => {
    Alert.alert("Message", item.text);
  };
  
  return (
    <View
      style={[
        styles.messageBubble,
        isMyMessage ? styles.myMessage : styles.otherMessage,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.8}
        onLongPress={handleLongPress}
        delayLongPress={500}
      >
        {vibrationPattern ? (
          <View style={{ alignItems: 'center' }}>
            <LottieView
              source={vibrationPattern.animation}
              autoPlay
              loop
              style={styles.vibrationAnimationContainer}
              speed={0.8}
              renderMode={Platform.OS === 'ios' ? 'SOFTWARE' : 'AUTOMATIC'}
              resizeMode="contain"
              cacheStrategy="strong"
            />
            <Text style={styles.patternName}>{vibrationPattern.name}</Text>
          </View>
        ) : (
          <View>
            <Text style={isMyMessage ? styles.myMessageText : styles.otherMessageText}>
              {item.text}
            </Text>
            <Text style={styles.messageTime}>{formattedTime}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
});

MessageBubble.displayName = 'MessageBubble';

// ChatHeader component
const ChatHeader = memo(({
  friendName,
  friendImage,
  onBack,
  onOpenVibrationModal,
  onShowDatePicker,
  timeRemaining,
  selectedDate,
  isCountdownExpired,
  isTyping
}) => {
  return (
    <View style={styles.header}>
      <TouchableOpacity 
        onPress={onBack}
        style={styles.iconButton}
        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
      >
        <Icon name="arrow-back" size={24} color={colors.primary} />
      </TouchableOpacity>
      
      <View style={styles.headerContent}>
        <Image 
          source={{ uri: friendImage }} 
          style={styles.avatar}
          resizeMode="cover"
        />
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.headerText} numberOfLines={1}>
            {friendName}
          </Text>
          {isTyping && (
            <Text style={styles.typingText}>typing...</Text>
          )}
        </View>
      </View>
      
      <View style={{ flex: 1 }} />
      
      <TouchableOpacity 
        onPress={onShowDatePicker}
        style={styles.timerDisplay}
      >
        <Icon 
          name={selectedDate ? "time-outline" : "calendar-outline"} 
          size={18} 
          color={isCountdownExpired ? colors.error : colors.primary} 
        />
        <Text 
          style={[
            styles.timerText, 
            isCountdownExpired && { color: colors.error, fontWeight: "bold" }
          ]}
          numberOfLines={1}
        >
          {selectedDate ? timeRemaining : "Schedule"}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        onPress={onOpenVibrationModal}
        style={{ marginLeft: 12 }}
        hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
      >
        <LottieView
          source={require("../assets/animations/Animation - 1740152308767.json")}
          autoPlay
          loop
          style={{ width: 36, height: 36 }}
          cacheStrategy="strong"
        />
      </TouchableOpacity>
    </View>
  );
});

ChatHeader.displayName = 'ChatHeader';

// ChatInput component
const ChatInput = memo(({ onSendMessage, onOpenVibrationModal, onTyping }) => {
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);
  
  const handleSend = () => {
    if (message.trim().length > 0) {
      onSendMessage(message);
      setMessage('');
      inputRef.current?.focus();
      onTyping(false);
    }
  };
  
  const handleChangeText = (text) => {
    setMessage(text);
    onTyping(text.length > 0);
  };
  
  const handleKeyPress = ({ nativeEvent }) => {
    if (Platform.OS === 'web' && nativeEvent.key === 'Enter' && !nativeEvent.shiftKey) {
      handleSend();
    }
  };
  
  return (
    <View style={styles.inputContainer}>
      <View style={styles.inputWrapper}>
        <TouchableOpacity 
          onPress={onOpenVibrationModal}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="happy-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
        
        <TextInput
          ref={inputRef}
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor={colors.textSecondary}
          value={message}
          onChangeText={handleChangeText}
          multiline
          maxLength={500}
          returnKeyType="default"
          blurOnSubmit={false}
          onKeyPress={handleKeyPress}
        />
      </View>
      
      <TouchableOpacity 
        onPress={handleSend}
        style={[
          styles.sendButton,
          !message.trim() && { opacity: 0.6 }
        ]}
        disabled={!message.trim()}
      >
        <Icon name="send" size={20} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
});

ChatInput.displayName = 'ChatInput';

// VibrationPatternModal component
const VibrationPatternModal = memo(({
  isVisible,
  onClose,
  onSelectPattern
}) => {
  const renderPatternItem = ({ item }) => (
    <TouchableOpacity 
      style={[
        styles.patternItem,
        { backgroundColor: colors.cardBackground }
      ]}
      onPress={() => onSelectPattern(item)}
      activeOpacity={0.7}
    >
      <LottieView
        source={item.animation}
        autoPlay
        loop
        style={{ width: 80, height: 80 }}
        speed={0.7}
        renderMode={Platform.OS === 'ios' ? 'SOFTWARE' : 'AUTOMATIC'}
        resizeMode="contain"
        cacheStrategy="strong"
      />
      <Text style={styles.patternName}>{item.name}</Text>
    </TouchableOpacity>
  );
  
  const numColumns = width > 500 ? 3 : 2;
  
  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      backdropTransitionOutTiming={0}
      swipeDirection={['down']}
      onSwipeComplete={onClose}
      propagateSwipe={true}
      style={{ margin: 20, justifyContent: 'flex-end' }}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      useNativeDriverForBackdrop
      avoidKeyboard
      backdropColor={colors.modalBackground}
    >
      <View style={styles.modalContainer}>
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <View 
            style={{ 
              width: 40, 
              height: 5, 
              backgroundColor: colors.divider, 
              borderRadius: 5,
              marginBottom: 16
            }} 
          />
          <Text style={styles.modalTitle}>Send Vibration</Text>
        </View>
        
        <FlatList
          data={vibrationPatterns}
          renderItem={renderPatternItem}
          keyExtractor={(item) => item.id.toString()}
          numColumns={numColumns}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={7}
          removeClippedSubviews={Platform.OS !== 'web'}
        />
      </View>
    </Modal>
  );
});

VibrationPatternModal.displayName = 'VibrationPatternModal';

// Main Chat Screen component
const ChatScreen = () => {
  const router = useRouter();
  const { friendName, friendId } = useLocalSearchParams();
  
  const auth = getAuth();
  const db = getFirestore();
  
  const [roomId, setRoomId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [friendImage, setFriendImage] = useState(null);
  const [isVibrationModalVisible, setVibrationModalVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState('date');
  const [dateForPicker, setDateForPicker] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [isExpired, setIsExpired] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [lastTypingUpdate, setLastTypingUpdate] = useState(0);
  
  const flatListRef = useRef(null);
  const messagesRef = useRef([]);
  const typingTimeoutRef = useRef(null);
  const userId = auth.currentUser?.uid;
  
  const [fontsLoaded] = useFonts({
    Cus: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
  });

  // Send notification helper
  const sendNotification = async (title, body) => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      });
    } catch (error) {
      console.error("Error sending notification:", error);
    }
  };

  // Initialize chat room and fetch messages
  useEffect(() => {
    const initializeChatRoom = async () => {
      if (!userId || !friendId) {
        setLoading(false);
        return;
      }
      
      try {
        // Check if chat room already exists
        const roomQuery = query(
          collection(db, "rooms"),
          where("user1Id", "in", [userId, friendId]),
          where("user2Id", "in", [userId, friendId])
        );
        
        const snapshot = await getDocs(roomQuery);
        
        let roomDocId;
        if (snapshot.empty) {
          // Create new room if doesn't exist
          const newRoom = await addDoc(collection(db, "rooms"), {
            user1Id: userId,
            user2Id: friendId,
            createdAt: serverTimestamp()
          });
          roomDocId = newRoom.id;
        } else {
          roomDocId = snapshot.docs[0].id;
        }
        
        setRoomId(roomDocId);
        
        // Fetch initial messages
        const messagesQuery = query(
          collection(db, "rooms", roomDocId, "messages"),
          orderBy("createdAt", "asc")
        );
        
        const messagesSnapshot = await getDocs(messagesQuery);
        const initialMessages = messagesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date()
        }));
        
        setMessages(initialMessages);
        messagesRef.current = initialMessages;
        
        // Set up real-time listener for new messages
        const unsubscribeMessages = onSnapshot(
          query(
            collection(db, "rooms", roomDocId, "messages"),
            orderBy("createdAt", "desc"),
            limit(1)
          ),
          (snapshot) => {
            snapshot.docChanges().forEach((change) => {
              if (change.type === "added") {
                const newMessage = {
                  id: change.doc.id,
                  ...change.doc.data(),
                  createdAt: change.doc.data().createdAt?.toDate() || new Date()
                };
                
                if (!messagesRef.current.some(msg => msg.id === newMessage.id)) {
                  setMessages(prev => [...prev, newMessage]);
                  messagesRef.current = [...messagesRef.current, newMessage];
                  
                  if (newMessage.vibrationPattern && newMessage.user._id !== userId) {
                    Vibration.vibrate(newMessage.vibrationPattern);
                    sendNotification(`${friendName} sent a vibration`, `You received a ${newMessage.text}`);
                  }
                }
              }
            });
          }
        );
        
        // Set up typing indicator listener
        const typingDocRef = doc(db, "typing", `${roomDocId}_${friendId}`);
        const unsubscribeTyping = onSnapshot(typingDocRef, (doc) => {
          if (doc.exists()) {
            const typingData = doc.data();
            const now = Date.now();
            
            // Only update if the typing status is recent (within 3 seconds)
            if (now - typingData.timestamp?.toMillis() < 3000) {
              setIsTyping(typingData.isTyping);
            } else if (isTyping) {
              setIsTyping(false);
            }
          }
        });
        
        // Fetch friend's profile image
        const friendDoc = await getDoc(doc(db, "users", friendId));
        if (friendDoc.exists()) {
          setFriendImage(friendDoc.data().photoURL || 
            "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg");
        } else {
          setFriendImage("https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg");
        }
        
        // Check for existing scheduled meeting
        const userIds = [userId, friendId].sort();
        const bondDocId = `${userIds[0]}_${userIds[1]}`;
        const bondDoc = await getDoc(doc(db, "bonds", bondDocId));
        if (bondDoc.exists() && bondDoc.data().nextMeet) {
          setSelectedDate(bondDoc.data().nextMeet.toDate());
        }
        
        setLoading(false);
        
        return () => {
          unsubscribeMessages();
          unsubscribeTyping();
          if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
          }
        };
      } catch (err) {
        console.error("Error initializing chat room:", err);
        setLoading(false);
      }
    };
    
    initializeChatRoom();
  }, [friendId, userId]);

  // Update typing status in Firestore
  const updateTypingStatus = useCallback(async (isUserTyping) => {
    if (!roomId || !userId) return;
    
    const now = Date.now();
    // Throttle updates to once every 500ms
    if (now - lastTypingUpdate < 500) return;
    
    setLastTypingUpdate(now);
    
    try {
      const typingDocRef = doc(db, "typing", `${roomId}_${userId}`);
      await setDoc(typingDocRef, {
        isTyping: isUserTyping,
        timestamp: serverTimestamp()
      }, { merge: true });
      
      // Clear typing status after 3 seconds if user stops typing
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      if (isUserTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          setDoc(typingDocRef, {
            isTyping: false,
            timestamp: serverTimestamp()
          }, { merge: true });
        }, 3000);
      }
    } catch (error) {
      console.error("Error updating typing status:", error);
    }
  }, [roomId, userId, lastTypingUpdate]);
  
  // Handle typing state changes
  const handleTyping = useCallback((isTyping) => {
    setIsTyping(isTyping);
    updateTypingStatus(isTyping);
  }, [updateTypingStatus]);
  
  // Optimized bond score calculation
  const updateBondScore = useCallback(async () => {
    if (!userId || !friendId || messagesRef.current.length === 0) return;
    
    try {
      const userIds = [userId, friendId].sort();
      const bondDocId = `${userIds[0]}_${userIds[1]}`;
      const bondRef = doc(db, "bonds", bondDocId);
      
      // Calculate score based on message count and vibrations
      const messageCount = messagesRef.current.length;
      const vibrationCount = messagesRef.current.filter(m => m.vibrationPattern).length;
      
      // More weight to recent messages
      const recentMessages = messagesRef.current
        .filter(m => differenceInDays(new Date(), m.createdAt) < 7);
      
      const baseScore = messageCount * 5 + recentMessages.length * 5;
      const vibrationBonus = vibrationCount * 15;
      const totalScore = baseScore + vibrationBonus;
      
      // Cap the score at 1000
      const cappedScore = Math.min(totalScore, 1000);
      const bondScore = Math.floor(cappedScore / 20);
      
      await setDoc(
        bondRef,
        {
          bondScore,
          score: cappedScore,
          lastUpdated: serverTimestamp()
        },
        { merge: true }
      );
    } catch (err) {
      console.error("Error updating bond score:", err);
    }
  }, [friendId, userId]);
  
  // Update bond score when messages change (debounced)
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (messagesRef.current.length > 0) {
        updateBondScore();
      }
    }, 5000); // Update every 5 seconds when messages change
    
    return () => clearTimeout(debounceTimer);
  }, [messages, updateBondScore]);
  
  // Update the timer every second
  useEffect(() => {
    if (selectedDate) {
      const updateTimer = () => {
        const result = calculateTimeRemaining(selectedDate);
        setTimeRemaining(result.text);
        setIsExpired(result.isExpired);
        
        if (result.isExpired) {
          sendNotification("Meet Time!", `It's time to meet ${friendName}!`);
        }
      };
      
      updateTimer();
      
      const interval = setInterval(() => {
        updateTimer();
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [selectedDate, friendName]);
  
  // Handle sending messages
  const handleSendMessage = useCallback(async (text) => {
    if (!text.trim() || !roomId || !userId) return;
    
    const message = {
      text,
      createdAt: serverTimestamp(),
      user: {
        _id: userId,
        name: auth.currentUser?.displayName || "You",
      },
      read: false,
    };
    
    try {
      await addDoc(collection(db, "rooms", roomId, "messages"), message);
      Keyboard.dismiss();
    } catch (error) {
      console.error("Message send failed:", error);
    }
  }, [roomId, userId]);
  
  // Handle sending a vibration pattern
  const handleVibrationPattern = useCallback(async (pattern) => {
    setVibrationModalVisible(false);
    
    if (!roomId || !userId) return;
    
    const message = {
      text: `Vibration Pattern: ${pattern.name}`,
      createdAt: serverTimestamp(),
      user: {
        _id: userId,
        name: auth.currentUser?.displayName || "You",
      },
      read: false,
      vibrationPattern: pattern.pattern,
      animationId: pattern.id,
    };
    
    try {
      await addDoc(collection(db, "rooms", roomId, "messages"), message);
      Keyboard.dismiss();
    } catch (error) {
      console.error("Vibration pattern send failed:", error);
    }
  }, [roomId, userId]);
  
  // Handle date selection from calendar
  const handleDateTimeChange = useCallback((event, selectedDate) => {
    if (datePickerMode === 'date') {
      if (selectedDate) {
        setDateForPicker(selectedDate);
        setDatePickerMode('time');
      } else {
        setShowDatePicker(false);
      }
    } else {
      setShowDatePicker(false);
      
      if (selectedDate) {
        const combinedDate = new Date(dateForPicker);
        combinedDate.setHours(selectedDate.getHours());
        combinedDate.setMinutes(selectedDate.getMinutes());
        
        setSelectedDate(combinedDate);
        
        // Save to Firestore
        const userIds = [userId, friendId].sort();
        const bondDocId = `${userIds[0]}_${userIds[1]}`;
        setDoc(doc(db, "bonds", bondDocId), {
          nextMeet: combinedDate
        }, { merge: true });
      }
      
      setDatePickerMode('date');
    }
  }, [datePickerMode, dateForPicker, friendId, userId]);
  
  // Render optimized message list
  const renderMessage = useCallback(({ item }) => {
    return (
      <MessageBubble
        item={item}
        isMyMessage={item.user?._id === userId}
      />
    );
  }, [userId]);
  
  const keyExtractor = useCallback((item) => item.id, []);
  
  const getItemLayout = useCallback((data, index) => ({
    length: 100, // Average message height
    offset: 100 * index,
    index,
  }), []);
  
  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <View style={styles.container}>
          <ChatHeader
            friendName={friendName}
            friendImage={friendImage}
            onBack={() => router.back()}
            onOpenVibrationModal={() => setVibrationModalVisible(true)}
            onShowDatePicker={() => setShowDatePicker(true)}
            timeRemaining={timeRemaining}
            selectedDate={selectedDate}
            isCountdownExpired={isExpired}
            isTyping={isTyping}
          />
          
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={keyExtractor}
            getItemLayout={getItemLayout}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            initialNumToRender={20}
            maxToRenderPerBatch={10}
            windowSize={21}
            removeClippedSubviews
            onContentSizeChange={() => {
              if (messages.length > 0) {
                flatListRef.current?.scrollToEnd({ animated: true });
              }
            }}
            onLayout={() => {
              if (messages.length > 0) {
                flatListRef.current?.scrollToEnd({ animated: true });
              }
            }}
          />
          
          <ChatInput
            onSendMessage={handleSendMessage}
            onOpenVibrationModal={() => setVibrationModalVisible(true)}
            onTyping={handleTyping}
          />
          
          <VibrationPatternModal
            isVisible={isVibrationModalVisible}
            onClose={() => setVibrationModalVisible(false)}
            onSelectPattern={handleVibrationPattern}
          />
          
          {showDatePicker && (
            <DateTimePicker
              value={dateForPicker}
              mode={datePickerMode}
              is24Hour={false}
              display="default"
              onChange={handleDateTimeChange}
              minimumDate={new Date()}
              textColor={colors.primary}
              themeVariant="dark"
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.headerBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerText: {
    fontFamily: "Cus",
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  typingText: {
    fontFamily: "Cus",
    fontSize: 12,
    color: colors.primary,
    marginTop: 2,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: colors.divider,
  },
  timerDisplay: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.inputBackground,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  timerText: {
    fontFamily: "Cus",
    fontSize: 12,
    color: colors.textPrimary,
    marginLeft: 4,
  },
  iconButton: {
    padding: 8,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 24,
  },
  messageBubble: {
    maxWidth: "80%",
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: colors.myMessage,
    borderTopRightRadius: 4,
  },
  otherMessage: {
    alignSelf: "flex-start",
    backgroundColor: colors.otherMessage,
    borderTopLeftRadius: 4,
  },
  myMessageText: {
    fontFamily: "Cus",
    fontSize: 14,
    color: colors.myMessageText,
    lineHeight: 20,
  },
  otherMessageText: {
    fontFamily: "Cus",
    fontSize: 14,
    color: colors.otherMessageText,
    lineHeight: 20,
  },
  messageTime: {
    fontFamily: "Cus",
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
    alignSelf: "flex-end",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  inputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.inputBackground,
    borderRadius: 24,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontFamily: "Cus",
    fontSize: 14,
    color: colors.textPrimary,
    padding: Platform.OS === "ios" ? 12 : 8,
    maxHeight: 100,
  },
  sendButton: {
    marginLeft: 8,
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  modalContainer: {
    backgroundColor: colors.cardBackground,
    borderRadius: 16,
    padding: 16,
    maxHeight: height * 0.7,
  },
  modalTitle: {
    fontFamily: "Cus",
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 16,
    textAlign: "center",
  },
  patternItem: {
    width: "48%",
    marginBottom: 16,
    padding: 12,
    backgroundColor: colors.inputBackground,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: "1%",
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  patternName: {
    fontFamily: "Cus",
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
    marginTop: 8,
    textAlign: "center",
  },
  vibrationAnimationContainer: {
    width: 120,
    height: 120,
    alignSelf: "center",
  },
});

export default memo(ChatScreen);