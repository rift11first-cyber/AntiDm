import React, { useState, useEffect, useRef } from "react";
import {
  Dimensions,
  StyleSheet,
  View,
  Text,
  Modal,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import Icon from "react-native-vector-icons/Ionicons";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import Geolocation from "react-native-geolocation-service";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

// Custom font styles
const fontFamily = "Quicksand";
const fontConfig = {
  regular: { fontFamily: `${fontFamily}-Regular` },
  medium: { fontFamily: `${fontFamily}-Medium` },
  bold: { fontFamily: `${fontFamily}-Bold` },
  semiBold: { fontFamily: `${fontFamily}-SemiBold` },
};

// Enhanced college data with better images
const COLLEGES = [
  {
    id: "college1",
    name: "Amrita Vishwa Vidyapeetham",
    shortName: "Amrita Chennai",
    logo: "https://img.youtube.com/vi/Lu-7RmiQJ38/mqdefault.jpg",
    location: { latitude: 12.8406, longitude: 80.1534 },
    vibe: "buzzing",
    activeUsers: 342,
    banner: "https://webfiles.amrita.edu/2019/06/8cpBy7xk-Banner-1384-chennai.jpg",
    description: "Ranked among India's top universities with a beautiful campus in Chennai",
  },
];

// Enhanced content with more variety
const COLLEGE_CONTENT = {
  college1: [
    {
      id: "post1",
      type: "whisper",
      text: "Why does the Ettimadai mess food taste different on weekends? 😅",
      mood: "fed-up",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      reactions: { "💀": 42, "🤝": 15, "😂": 28 },
      comments: [
        { id: "c1", text: "Because the regular cooks get weekends off!", user: "Anonymous", timestamp: new Date(Date.now() - 1000 * 60 * 25) },
        { id: "c2", text: "I actually like the weekend food better", user: "MessEnjoyer", timestamp: new Date(Date.now() - 1000 * 60 * 15) },
      ],
    },
    {
      id: "post2",
      type: "confession",
      text: "I've been using the 'I have class' excuse to skip all the fests... but I'm just playing Valorant in my room",
      location: "Hostel Block C",
      timestamp: new Date(Date.now() - 1000 * 60 * 120),
      comments: [
        { id: "c3", text: "Same here but with Apex Legends", user: "Gamer123", timestamp: new Date(Date.now() - 1000 * 60 * 90) },
        { id: "c4", text: "At least come to the tech fest!", user: "FestOrganizer", timestamp: new Date(Date.now() - 1000 * 60 * 60) },
      ],
    },
    {
      id: "post3",
      type: "poll",
      question: "Best place to hangout on campus?",
      options: [
        { text: "Food Court", votes: 78 },
        { text: "Central Library", votes: 45 },
        { text: "Amphitheatre", votes: 92 },
        { text: "Sports Complex", votes: 37 },
      ],
      timestamp: new Date(Date.now() - 1000 * 60 * 180),
      comments: [
        { id: "c5", text: "Amphitheatre has the best vibes during sunset", user: "SunsetLover", timestamp: new Date(Date.now() - 1000 * 60 * 150) },
      ],
    },
  ],
  college2: [
    // Similar content for other colleges
  ],
  college3: [
    // Similar content for other colleges
  ],
};

const ViewCollegeMap = () => {
  const router = useRouter();
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isActionMenuVisible, setIsActionMenuVisible] = useState(false);
  const [viewMode, setViewMode] = useState("all");
  const [selectedPost, setSelectedPost] = useState(null);
  const [newComment, setNewComment] = useState("");
  const mapRef = useRef(null);
  const scrollViewRef = useRef(null);
  const commentInputRef = useRef(null);

  useEffect(() => {
    const requestLocationPermission = async () => {
      if (Platform.OS === "android") {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            {
              title: "Location Permission",
              message: "We need your location to show nearby colleges.",
              buttonNeutral: "Ask Me Later",
              buttonNegative: "Cancel",
              buttonPositive: "OK",
            }
          );
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            getCurrentLocation();
          }
        } catch (err) {
          console.warn(err);
        }
      } else {
        getCurrentLocation();
      }
    };

    const getCurrentLocation = () => {
      Geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCurrentLocation({ latitude, longitude });

          if (mapRef.current) {
            mapRef.current.animateToRegion({
              latitude,
              longitude,
              latitudeDelta: 0.5,
              longitudeDelta: 0.5,
            });
          }
        },
        (error) => {
          console.log(error.code, error.message);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    };

    requestLocationPermission();
  }, []);

  const handleCollegePress = (college) => {
    setSelectedCollege(college);
    setIsModalVisible(true);
    setSelectedPost(null); // Reset selected post when changing colleges
  };

  const handlePostPress = (post) => {
    setSelectedPost(post);
  };

  const handleBackToPosts = () => {
    setSelectedPost(null);
  };

  const handleAddComment = () => {
    if (!newComment.trim() || !selectedPost) return;
    
    // In a real app, you would add this to your backend
    const newCommentObj = {
      id: `comment${Date.now()}`,
      text: newComment,
      user: "You",
      timestamp: new Date(),
    };
    
    // Update the post's comments
    const updatedPost = {
      ...selectedPost,
      comments: [...(selectedPost.comments || []), newCommentObj],
    };
    
    setSelectedPost(updatedPost);
    setNewComment("");
    
    // Scroll to the new comment
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const renderContentItem = ({ item }) => {
    if (item.type === "whisper") {
      return (
        <TouchableOpacity 
          style={styles.contentItem}
          onPress={() => handlePostPress(item)}
          activeOpacity={0.8}
        >
          <View style={styles.whisperHeader}>
            <View style={styles.moodContainer}>
              <Text style={styles.moodEmoji}>
                {item.mood === "fed-up" ? "😫" : item.mood === "annoyed" ? "😤" : "🤫"}
              </Text>
              <Text style={styles.postTypeBadge}>Whisper</Text>
            </View>
            <Text style={styles.timestamp}>
              {formatTimestamp(item.timestamp)}
            </Text>
          </View>
          <Text style={styles.whisperText}>{item.text}</Text>
          <View style={styles.postFooter}>
            <View style={styles.reactionContainer}>
              {Object.entries(item.reactions).map(([emoji, count]) => (
                <TouchableOpacity key={emoji} style={styles.reactionButton}>
                  <Text style={styles.reactionEmoji}>{emoji}</Text>
                  <Text style={styles.reactionCount}>{count}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.addReactionButton}>
                <Icon name="add" size={16} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.commentPreview}>
              <Icon name="chatbubble-outline" size={16} color="#666" />
              <Text style={styles.commentCount}>{item.comments?.length || 0}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      );
    } else if (item.type === "confession") {
      return (
        <TouchableOpacity 
          style={styles.contentItem}
          onPress={() => handlePostPress(item)}
          activeOpacity={0.8}
        >
          <View style={styles.postHeader}>
            <Text style={styles.postTypeBadge}>Confession</Text>
            <Text style={styles.timestamp}>
              {formatTimestamp(item.timestamp)}
            </Text>
          </View>
          <Text style={styles.confessionText}>{item.text}</Text>
          {item.location && (
            <Text style={styles.confessionLocation}>📍 {item.location}</Text>
          )}
          <View style={styles.postFooter}>
            <TouchableOpacity style={styles.commentPreview}>
              <Icon name="chatbubble-outline" size={16} color="#666" />
              <Text style={styles.commentCount}>{item.comments?.length || 0}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      );
    } else if (item.type === "poll") {
      const totalVotes = item.options.reduce((sum, option) => sum + option.votes, 0);
      
      return (
        <TouchableOpacity 
          style={styles.contentItem}
          onPress={() => handlePostPress(item)}
          activeOpacity={0.8}
        >
          <View style={styles.postHeader}>
            <Text style={styles.postTypeBadge}>Poll</Text>
            <Text style={styles.timestamp}>
              {formatTimestamp(item.timestamp)}
            </Text>
          </View>
          <Text style={styles.pollQuestion}>{item.question}</Text>
          {item.options.map((option) => (
            <TouchableOpacity key={option.text} style={styles.pollOption}>
              <View style={styles.pollBarContainer}>
                <View
                  style={[
                    styles.pollBar,
                    {
                      width: `${(option.votes / totalVotes) * 100}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.pollOptionText}>
                {option.text} ({option.votes} votes, {Math.round((option.votes / totalVotes) * 100)}%)
              </Text>
            </TouchableOpacity>
          ))}
          <View style={styles.postFooter}>
            <Text style={styles.totalVotes}>{totalVotes} total votes</Text>
            <TouchableOpacity style={styles.commentPreview}>
              <Icon name="chatbubble-outline" size={16} color="#666" />
              <Text style={styles.commentCount}>{item.comments?.length || 0}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      );
    }
  };

  const renderComment = ({ item }) => (
    <View style={styles.commentItem}>
      <View style={styles.commentHeader}>
        <Text style={styles.commentUser}>{item.user}</Text>
        <Text style={styles.commentTimestamp}>
          {formatTimestamp(item.timestamp)}
        </Text>
      </View>
      <Text style={styles.commentText}>{item.text}</Text>
    </View>
  );

  const formatTimestamp = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;

    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  const getVibeColor = (vibe) => {
    switch (vibe) {
      case "calm":
        return "#4CAF50"; // Green
      case "buzzing":
        return "#FFC107"; // Yellow
      case "exploding":
        return "#F44336"; // Red
      default:
        return "#9E9E9E"; // Grey
    }
  };

  const filteredContent = selectedCollege 
    ? (COLLEGE_CONTENT[selectedCollege.id] || []).filter(item => {
        if (viewMode === "all") return true;
        return item.type === `${viewMode}`;
      })
    : [];

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={{
          latitude: 12.8406,
          longitude: 80.1534,
          latitudeDelta: 0.5,
          longitudeDelta: 0.5,
        }}
        showsUserLocation={true}
        showsMyLocationButton={true}
        customMapStyle={mapStyle}
      >
        {COLLEGES.map((college) => (
          <Marker
            key={college.id}
            coordinate={college.location}
            onPress={() => handleCollegePress(college)}
          >
            <View style={styles.markerContainer}>
              <View
                style={[
                  styles.vibeIndicator,
                  { backgroundColor: getVibeColor(college.vibe) },
                ]}
              />
              <View style={styles.collegeLogoContainer}>
                <Image
                  source={{ uri: college.logo }}
                  style={styles.collegeLogo}
                />
              </View>
              <View style={styles.activeUsersBadge}>
                <Text style={styles.activeUsersText}>
                  {college.activeUsers}+
                </Text>
              </View>
            </View>
          </Marker>
        ))}
      </MapView>

      <Modal 
        visible={isModalVisible} 
        animationType="slide"
        transparent={false}
        statusBarTranslucent={true}
      >
        {selectedCollege && (
          <View style={styles.fullScreenModal}>
            {/* College Header with Banner */}
            <View style={styles.collegeBannerContainer}>
              <Image
                source={{ uri: selectedCollege.banner }}
                style={styles.collegeBanner}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['rgba(0,0,0,0.8)', 'transparent']}
                style={styles.bannerGradient}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}
              />
              
              <View style={styles.collegeHeader}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setIsModalVisible(false)}
                >
                  <Icon name="arrow-back" size={24} color="white" />
                </TouchableOpacity>
                
                <View style={styles.collegeHeaderContent}>
                  <Image
                    source={{ uri: selectedCollege.logo }}
                    style={styles.collegeHeaderLogo}
                  />
                  <View style={styles.collegeTitle}>
                    <Text style={styles.collegeName}>{selectedCollege.shortName}</Text>
                    <View style={styles.vibeContainer}>
                      <View
                        style={[
                          styles.vibeDot,
                          { backgroundColor: getVibeColor(selectedCollege.vibe) },
                        ]}
                      />
                      <Text style={styles.vibeText}>
                        {selectedCollege.vibe.toUpperCase()} • {selectedCollege.activeUsers} active
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Post Detail View */}
            {selectedPost ? (
              <View style={styles.postDetailContainer}>
                <TouchableOpacity 
                  style={styles.backButton}
                  onPress={handleBackToPosts}
                >
                  <Icon name="arrow-back" size={24} color="#8A2BE2" />
                  <Text style={styles.backButtonText}>Back to posts</Text>
                </TouchableOpacity>
                
                <ScrollView
                  style={styles.postDetailScroll}
                  ref={scrollViewRef}
                  contentContainerStyle={styles.postDetailContent}
                >
                  <View style={styles.postDetailHeader}>
                    {selectedPost.type === "whisper" && (
                      <View style={styles.moodContainer}>
                        <Text style={styles.moodEmoji}>
                          {selectedPost.mood === "fed-up" ? "😫" : selectedPost.mood === "annoyed" ? "😤" : "🤫"}
                        </Text>
                        <Text style={styles.postTypeBadge}>Whisper</Text>
                      </View>
                    )}
                    {selectedPost.type !== "whisper" && (
                      <Text style={styles.postTypeBadge}>
                        {selectedPost.type === "confession" ? "Confession" : "Poll"}
                      </Text>
                    )}
                    <Text style={styles.timestamp}>
                      {formatTimestamp(selectedPost.timestamp)}
                    </Text>
                  </View>
                  
                  {selectedPost.type === "whisper" || selectedPost.type === "confession" ? (
                    <Text style={styles.postDetailText}>{selectedPost.text}</Text>
                  ) : (
                    <>
                      <Text style={styles.pollQuestion}>{selectedPost.question}</Text>
                      {selectedPost.options.map((option) => {
                        const totalVotes = selectedPost.options.reduce((sum, o) => sum + o.votes, 0);
                        return (
                          <View key={option.text} style={styles.pollOptionResult}>
                            <Text style={styles.pollOptionText}>
                              {option.text} ({option.votes} votes,)
                            </Text>
                            <View style={styles.pollBarContainer}>
                              <View
                                style={[
                                  styles.pollBar,
                                  {
                                    width: `${(option.votes / totalVotes) * 100}%`,
                                  },
                                ]}
                              />
                            </View>
                          </View>
                        );
                      })} 
                    </>
                  )}
                  
                  {selectedPost.location && (
                    <Text style={styles.postLocation}>📍 {selectedPost.location}</Text>
                  )}
                  
                  <View style={styles.commentsSection}>
                    <Text style={styles.commentsTitle}>
                      Comments ({selectedPost.comments?.length || 0})
                    </Text>
                    
                    {selectedPost.comments?.length ? (
                      <FlatList
                        data={selectedPost.comments}
                        renderItem={renderComment}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                      />
                    ) : (
                      <Text style={styles.noCommentsText}>No comments yet</Text>
                    )}
                  </View>
                </ScrollView>
                
                <KeyboardAvoidingView 
                  behavior={Platform.OS === "ios" ? "padding" : "height"}
                  style={styles.commentInputContainer}
                >
                  <TextInput
                    ref={commentInputRef}
                    style={styles.commentInput}
                    placeholder="Write a comment..."
                    value={newComment}
                    onChangeText={setNewComment}
                    multiline
                  />
                  <TouchableOpacity 
                    style={styles.commentSendButton}
                    onPress={handleAddComment}
                  >
                    <Icon name="send" size={20} color="white" />
                  </TouchableOpacity>
                </KeyboardAvoidingView>
              </View>
            ) : (
              <>
                {/* Filter Tabs */}
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterTabsContainer}
                >
                  <TouchableOpacity
                    style={[
                      styles.filterTab,
                      viewMode === "all" && styles.filterTabActive,
                    ]}
                    onPress={() => setViewMode("all")}
                  >
                    <Icon 
                      name="grid" 
                      size={16} 
                      color={viewMode === "all" ? "#8A2BE2" : "#666"} 
                    />
                    <Text
                      style={[
                        styles.filterTabText,
                        viewMode === "all" && styles.filterTabTextActive,
                      ]}
                    >
                      All Posts
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.filterTab,
                      viewMode === "whispers" && styles.filterTabActive,
                    ]}
                    onPress={() => setViewMode("whispers")}
                  >
                    <Icon 
                      name="chatbubble-ellipses" 
                      size={16} 
                      color={viewMode === "whispers" ? "#8A2BE2" : "#666"} 
                    />
                    <Text
                      style={[
                        styles.filterTabText,
                        viewMode === "whispers" && styles.filterTabTextActive,
                      ]}
                    >
                      Whispers
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.filterTab,
                      viewMode === "confessions" && styles.filterTabActive,
                    ]}
                    onPress={() => setViewMode("confessions")}
                  >
                    <Icon 
                      name="lock-open" 
                      size={16} 
                      color={viewMode === "confessions" ? "#8A2BE2" : "#666"} 
                    />
                    <Text
                      style={[
                        styles.filterTabText,
                        viewMode === "confessions" && styles.filterTabTextActive,
                      ]}
                    >
                      Confessions
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.filterTab,
                      viewMode === "polls" && styles.filterTabActive,
                    ]}
                    onPress={() => setViewMode("polls")}
                  >
                    <Icon 
                      name="stats-chart" 
                      size={16} 
                      color={viewMode === "polls" ? "#8A2BE2" : "#666"} 
                    />
                    <Text
                      style={[
                        styles.filterTabText,
                        viewMode === "polls" && styles.filterTabTextActive,
                      ]}
                    >
                      Polls
                    </Text>
                  </TouchableOpacity>
                </ScrollView>

                {/* College Description */}
                <View style={styles.collegeDescription}>
                  <Text style={styles.descriptionText}>
                    {selectedCollege.description}
                  </Text>
                </View>

                {/* Content List */}
                <FlatList
                  data={filteredContent}
                  keyExtractor={(item) => item.id}
                  renderItem={renderContentItem}
                  contentContainerStyle={styles.contentList}
                  ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                      <Icon name="chatbox-outline" size={60} color="#ddd" />
                      <Text style={styles.noContentText}>
                        No posts yet. Be the first to share!
                      </Text>
                    </View>
                  }
                />

                {/* Floating Action Button */}
                <TouchableOpacity
                  style={styles.chatFab}
                  onPress={() => setIsActionMenuVisible(!isActionMenuVisible)}
                >
                  <Icon name="add" size={24} color="white" />
                </TouchableOpacity>

                {isActionMenuVisible && (
                  <View style={styles.chatActionMenu}>
                    <TouchableOpacity
                      style={styles.chatActionButton}
                      onPress={() => {
                        setIsActionMenuVisible(false);
                        router.push({
                          pathname: "/create-post",
                          params: { type: "whisper", collegeId: selectedCollege?.id },
                        });
                      }}
                    >
                      <View style={[styles.actionIcon, { backgroundColor: "#FFC107" }]}>
                        <Icon name="chatbubble" size={20} color="white" />
                      </View>
                      <Text style={styles.chatActionText}>New Whisper</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.chatActionButton}
                      onPress={() => {
                        setIsActionMenuVisible(false);
                        router.push({
                          pathname: "/create-post",
                          params: { type: "confession", collegeId: selectedCollege?.id },
                        });
                      }}
                    >
                      <View style={[styles.actionIcon, { backgroundColor: "#F44336" }]}>
                        <Icon name="lock-open" size={20} color="white" />
                      </View>
                      <Text style={styles.chatActionText}>New Confession</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.chatActionButton}
                      onPress={() => {
                        setIsActionMenuVisible(false);
                        router.push({
                          pathname: "/create-poll",
                          params: { collegeId: selectedCollege?.id },
                        });
                      }}
                    >
                      <View style={[styles.actionIcon, { backgroundColor: "#4CAF50" }]}>
                        <Icon name="stats-chart" size={20} color="white" />
                      </View>
                      <Text style={styles.chatActionText}>Create Poll</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </View>
        )}
      </Modal>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          if (selectedCollege) {
            setIsModalVisible(true);
          } else {
            // Default to Amrita if no college selected
            setSelectedCollege(COLLEGES[0]);
            setIsModalVisible(true);
          }
        }}
      >
        <Icon name="chatbubbles" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
};

// Custom map styling for a cleaner look
const mapStyle = [
  {
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#f5f5f5"
      }
    ]
  },
  {
    "elementType": "labels.icon",
    "stylers": [
      {
        "visibility": "off"
      }
    ]
  },
  {
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#616161"
      }
    ]
  },
  {
    "elementType": "labels.text.stroke",
    "stylers": [
      {
        "color": "#f5f5f5"
      }
    ]
  },
  {
    "featureType": "administrative.land_parcel",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#bdbdbd"
      }
    ]
  },
  {
    "featureType": "poi",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#eeeeee"
      }
    ]
  },
  {
    "featureType": "poi",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#757575"
      }
    ]
  },
  {
    "featureType": "poi.park",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#e5e5e5"
      }
    ]
  },
  {
    "featureType": "poi.park",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#9e9e9e"
      }
    ]
  },
  {
    "featureType": "road",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#ffffff"
      }
    ]
  },
  {
    "featureType": "road.arterial",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#757575"
      }
    ]
  },
  {
    "featureType": "road.highway",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#dadada"
      }
    ]
  },
  {
    "featureType": "road.highway",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#616161"
      }
    ]
  },
  {
    "featureType": "road.local",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#9e9e9e"
      }
    ]
  },
  {
    "featureType": "transit.line",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#e5e5e5"
      }
    ]
  },
  {
    "featureType": "transit.station",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#eeeeee"
      }
    ]
  },
  {
    "featureType": "water",
    "elementType": "geometry",
    "stylers": [
      {
        "color": "#c9c9c9"
      }
    ]
  },
  {
    "featureType": "water",
    "elementType": "labels.text.fill",
    "stylers": [
      {
        "color": "#9e9e9e"
      }
    ]
  }
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  map: {
    width: "100%",
    height: "100%",
  },
  markerContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  collegeLogoContainer: {
    backgroundColor: 'white',
    padding: 5,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  collegeLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  vibeIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "white",
  },
  activeUsersBadge: {
    position: 'absolute',
    bottom: -10,
    backgroundColor: '#8A2BE2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'white',
  },
  activeUsersText: {
    fontSize: 10,
    color: "white",
    ...fontConfig.semiBold,
  },
  fullScreenModal: {
    flex: 1,
    backgroundColor: "#fff",
  },
  collegeBannerContainer: {
    height: 220,
    width: '100%',
    position: 'relative',
  },
  collegeBanner: {
    height: '100%',
    width: '100%',
  },
  bannerGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  collegeHeader: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
  },
  collegeHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  collegeHeaderLogo: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  collegeTitle: {
    marginLeft: 15,
  },
  collegeName: {
    fontSize: 22,
    color: 'white',
    ...fontConfig.bold,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  vibeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  vibeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  vibeText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    ...fontConfig.medium,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  closeButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 5,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  collegeDescription: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  descriptionText: {
    fontSize: 14,
    color: "#555",
    ...fontConfig.regular,
    lineHeight: 20,
  },
  filterTabsContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
    marginRight: 10,
    backgroundColor: '#f5f5f5',
  },
  filterTabActive: {
    backgroundColor: '#f0e6ff',
  },
  filterTabText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 5,
    ...fontConfig.semiBold,
  },
  filterTabTextActive: {
    color: "#8A2BE2",
  },
  contentList: {
    padding: 15,
    paddingBottom: 80,
  },
  contentItem: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  postHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: 'center',
    marginBottom: 10,
  },
  moodContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  moodEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  postTypeBadge: {
    fontSize: 12,
    color: "#8A2BE2",
    backgroundColor: '#f0e6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
    ...fontConfig.semiBold,
  },
  timestamp: {
    fontSize: 12,
    color: "#999",
    ...fontConfig.regular,
  },
  whisperText: {
    fontSize: 16,
    marginBottom: 10,
    lineHeight: 22,
    ...fontConfig.medium,
  },
  confessionText: {
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 22,
    ...fontConfig.medium,
  },
  confessionLocation: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    ...fontConfig.regular,
  },
  postFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  reactionContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: 'wrap',
  },
  reactionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
    marginBottom: 5,
  },
  reactionEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  reactionCount: {
    fontSize: 12,
    color: "#666",
    ...fontConfig.regular,
  },
  addReactionButton: {
    padding: 5,
  },
  commentPreview: {
    flexDirection: "row",
    alignItems: "center",
  },
  commentCount: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
    ...fontConfig.regular,
  },
  pollQuestion: {
    fontSize: 16,
    marginBottom: 15,
    ...fontConfig.semiBold,
  },
  pollOption: {
    marginBottom: 10,
  },
  pollOptionResult: {
    marginBottom: 12,
  },
  pollBarContainer: {
    height: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 4,
    marginBottom: 5,
    overflow: "hidden",
  },
  pollBar: {
    height: "100%",
    backgroundColor: "#8A2BE2",
  },
  pollOptionText: {
    fontSize: 14,
    marginBottom: 5,
    ...fontConfig.regular,
  },
  totalVotes: {
    fontSize: 12,
    color: "#999",
    ...fontConfig.regular,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  noContentText: {
    textAlign: "center",
    color: "#999",
    marginTop: 15,
    fontSize: 16,
    ...fontConfig.medium,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    backgroundColor: "#8A2BE2",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#8A2BE2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  chatFab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    backgroundColor: "#8A2BE2",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#8A2BE2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  chatActionMenu: {
    position: "absolute",
    right: 20,
    bottom: 86,
    backgroundColor: "white",
    borderRadius: 15,
    padding: 10,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  chatActionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  actionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  chatActionText: {
    color: "#333",
    ...fontConfig.medium,
  },
  // Post Detail Styles
  postDetailContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    paddingTop: 10,
  },
  backButtonText: {
    color: "#8A2BE2",
    marginLeft: 5,
    ...fontConfig.semiBold,
  },
  postDetailScroll: {
    flex: 1,
  },
  postDetailContent: {
    padding: 15,
    paddingBottom: 80,
  },
  postDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  postDetailText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 15,
    ...fontConfig.medium,
  },
  postLocation: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
    ...fontConfig.regular,
  },
  commentsSection: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 20,
  },
  commentsTitle: {
    fontSize: 16,
    color: "#333",
    marginBottom: 15,
    ...fontConfig.semiBold,
  },
  commentItem: {
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  commentUser: {
    fontSize: 14,
    color: "#8A2BE2",
    ...fontConfig.semiBold,
  },
  commentTimestamp: {
    fontSize: 12,
    color: "#999",
    ...fontConfig.regular,
  },
  commentText: {
    fontSize: 14,
    color: "#333",
    ...fontConfig.regular,
  },
  noCommentsText: {
    textAlign: 'center',
    color: "#999",
    marginVertical: 20,
    ...fontConfig.medium,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    maxHeight: 100,
    marginRight: 10,
  },
  commentSendButton: {
    backgroundColor: '#8A2BE2',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ViewCollegeMap;