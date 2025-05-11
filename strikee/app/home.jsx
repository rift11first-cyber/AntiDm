import { useRouter } from "expo-router";
import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Dimensions,
  StyleSheet,
  Image,
  TouchableOpacity,
  Text,
  FlatList,
  Animated,
  ActivityIndicator,
  Modal,
  SafeAreaView,
  Platform,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Ionicons,
  MaterialIcons,
  FontAwesome,
  Feather,
} from "@expo/vector-icons";
import { useFonts } from "expo-font";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  doc,
  updateDoc,
  increment,
} from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { Video } from "expo-av";

const { width, height } = Dimensions.get("window");

const Home = () => {
  const router = useRouter();
  const scrollX = useRef(new Animated.Value(0)).current;

  const [currentUserId, setCurrentUserId] = useState(null);
  const [friends, setFriends] = useState([]);
  const [userDetails, setUserDetails] = useState({});
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Emoji reactions
  const emojis = [
    { emoji: "❤️", name: "heart", color: "#ff6b6b" },
    { emoji: "😂", name: "laugh", color: "#feca57" },
    { emoji: "😮", name: "wow", color: "#5f27cd" },
    { emoji: "😢", name: "sad", color: "#54a0ff" },
    { emoji: "👍", name: "like", color: "#1dd1a1" },
    { emoji: "🔥", name: "fire", color: "#ff9f43" },
  ];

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
      fetchFriends();
    }
  }, [currentUserId]);

  useEffect(() => {
    if (friends.length > 0 || currentUserId) {
      fetchPosts();
    }
  }, [friends, currentUserId]);

  const fetchFriends = async () => {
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
          friends.push(friendId);
        }
      });

      // Also include current user's own posts
      friends.push(currentUserId);

      await fetchUserDetails(friends);
      setFriends(friends);
    } catch (error) {
      console.error("Error fetching friends:", error);
    }
  };

  const fetchUserDetails = async (friends) => {
    try {
      const firestore = getFirestore();
      const usersRef = collection(firestore, "users");
      const querySnapshot = await getDocs(usersRef);

      const users = {};
      querySnapshot.forEach((doc) => {
        const userData = doc.data();
        if (friends.includes(doc.id)) {
          users[doc.id] = userData;
        }
      });

      setUserDetails(users);
    } catch (error) {
      console.error("Error fetching user details:", error);
    }
  };

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const firestore = getFirestore();
      const postsRef = collection(firestore, "pulse");

      // Get all public posts and anonymous posts
      const publicQuery = query(postsRef, where("visibility", "==", "public"));
      const anonymousQuery = query(
        postsRef,
        where("visibility", "==", "anonymous")
      );

      // Get posts from friends (including private ones)
      const friendsPostsQuery =
        friends.length > 0
          ? query(postsRef, where("userId", "in", friends))
          : null;

      const [publicSnapshot, anonymousSnapshot, friendsSnapshot] =
        await Promise.all([
          getDocs(publicQuery),
          getDocs(anonymousQuery),
          friendsPostsQuery
            ? getDocs(friendsPostsQuery)
            : Promise.resolve(null),
        ]);

      const processSnapshot = (snapshot, includeAll = false) => {
        const posts = [];
        snapshot?.forEach((doc) => {
          const postData = doc.data();
          // For friends query, we need to filter out non-friends' private posts
          if (
            includeAll ||
            friends.includes(postData.userId) ||
            postData.visibility !== "private"
          ) {
            posts.push({ id: doc.id, ...postData });
          }
        });
        return posts;
      };

      let allPosts = [
        ...processSnapshot(publicSnapshot),
        ...processSnapshot(anonymousSnapshot),
        ...(friendsSnapshot ? processSnapshot(friendsSnapshot, true) : []),
      ];

      // Remove duplicates
      const uniquePosts = allPosts.filter(
        (post, index, self) => index === self.findIndex((p) => p.id === post.id)
      );

      // Sort posts by timestamp (newest first)
      uniquePosts.sort((a, b) => b.timestamp?.toDate() - a.timestamp?.toDate());
      setPosts(uniquePosts);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchFriends();
  };

  const handleEmojiReaction = async (postId, emojiName) => {
    const firestore = getFirestore();
    const postRef = doc(firestore, "pulse", postId);

    try {
      await updateDoc(postRef, {
        [`reactions.${emojiName}`]: increment(1),
      });

      // Update local state to reflect the change
      setPosts(
        posts.map((post) => {
          if (post.id === postId) {
            return {
              ...post,
              reactions: {
                ...post.reactions,
                [emojiName]: (post.reactions?.[emojiName] || 0) + 1,
              },
            };
          }
          return post;
        })
      );
    } catch (error) {
      console.error("Error updating reaction:", error);
    }
  };

  const renderFriendItem = ({ item }) => {
    const friendUser = userDetails[item];
    return (
      <View style={styles.friendItem}>
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: "friendbond",
              params: { friendName: friendUser?.name, friendId: item },
            })
          }
        >
          <View style={styles.friendImageContainer}>
            <LinearGradient
              colors={["#38b6ff", "#4d9bf5"]}
              style={styles.friendImageGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Image
                source={{
                  uri:
                    friendUser?.profilePicture ||
                    "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
                }}
                style={styles.friendImage}
              />
            </LinearGradient>
            {friendUser?.isActive && <View style={styles.activeBadge} />}
          </View>
          <Text style={styles.friendName} numberOfLines={1}>
            {friendUser?.name?.split(" ")[0] || "Friend"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderPostItem = ({ item }) => {
    const friendUser = userDetails[item.userId];
    const timestamp = item.timestamp?.toDate();
    const formattedTime = timestamp
      ? timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "";
    const formattedDate = timestamp
      ? timestamp.toLocaleDateString([], { month: "short", day: "numeric" })
      : "";

    // Check if the post has tags
    const hasTags = item.tags && item.tags.length > 0;
    // Check visibility type for display
    const isPrivate = item.visibility === "private";
    const isAnonymous = item.visibility === "anonymous";
    const isPublic = item.visibility === "public";

    // Don't show private posts from non-friends
    if (isPrivate && !friends.includes(item.userId)) {
      return null;
    }

    return (
      <View style={styles.postContainer}>
        <View style={styles.postHeader}>
          {!isAnonymous ? (
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "friendbond",
                  params: {
                    friendName: friendUser?.name,
                    friendId: item.userId,
                  },
                })
              }
            >
              <Image
                source={{
                  uri:
                    friendUser?.profilePicture ||
                    "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
                }}
                style={styles.postProfileImage}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.anonymousProfile}>
              <Ionicons name="person" size={20} color="white" />
            </View>
          )}
          <View style={styles.postHeaderText}>
            <Text style={styles.postAuthor}>
              {isAnonymous ? "Anonymous" : friendUser?.name || "Unknown"}
              {isPrivate && <Text style={styles.postPrivateBadge}> • 24h</Text>}
              {isPublic && (
                <Text style={styles.postPublicBadge}> • Public</Text>
              )}
            </Text>
            <View style={styles.postTimeContainer}>
              <Text style={styles.postTime}>{formattedTime}</Text>
              <Text style={styles.postDate}>{formattedDate}</Text>
              {item.location && !isAnonymous && (
                <View style={styles.locationContainer}>
                  <Ionicons name="location-outline" size={12} color="#6E767D" />
                  <Text style={styles.locationText} numberOfLines={1}>
                    {item.location}
                  </Text>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity style={styles.moreButton}>
            <Ionicons name="ellipsis-horizontal" size={18} color="#6E767D" />
          </TouchableOpacity>
        </View>

        {item.content && <Text style={styles.postText}>{item.content}</Text>}

        {item.mediaURI && (
          <TouchableOpacity
            onPress={() => handleMediaClick(item)}
            activeOpacity={0.9}
            style={styles.mediaContainer}
          >
            {item.mediaType === "image" ? (
              <Image
                source={{ uri: item.mediaURI }}
                style={styles.postImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.videoContainer}>
                <Video
                  source={{ uri: item.mediaURI }}
                  style={styles.postImage}
                  resizeMode="cover"
                  shouldPlay={false}
                  isMuted
                />
                <View style={styles.videoPlayButton}>
                  <Ionicons name="play" size={30} color="white" />
                </View>
              </View>
            )}
          </TouchableOpacity>
        )}

        {/* Tags section */}
        {hasTags && (
          <View style={styles.tagsContainer}>
            {item.tags.map((tag, index) => (
              <View key={index} style={styles.tagItem}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.emojiContainer}>
          {emojis.map((emojiData) => (
            <TouchableOpacity
              key={emojiData.name}
              onPress={() => handleEmojiReaction(item.id, emojiData.name)}
              style={[
                styles.emojiButton,
                item.reactions?.[emojiData.name] > 0 && {
                  backgroundColor: `${emojiData.color}20`,
                },
              ]}
            >
              <Text style={styles.emoji}>{emojiData.emoji}</Text>
              {item.reactions?.[emojiData.name] > 0 && (
                <Text style={[styles.emojiCount, { color: emojiData.color }]}>
                  {item.reactions[emojiData.name]}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const handleMediaClick = (item) => {
    setSelectedMedia(item);
    setIsFullScreen(true);
  };

  const closeFullScreen = () => {
    setSelectedMedia(null);
    setIsFullScreen(false);
  };

  const [fontsLoaded] = useFonts({
    Cus: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    CusBold: require("../assets/fonts/Quicksand/static/Quicksand-Bold.ttf"),
    CusMedium: require("../assets/fonts/Quicksand/static/Quicksand-Medium.ttf"),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#38b6ff" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={["#000000", "#121212"]}
        style={styles.backgroundGradient}
      >
        <ScrollView
          style={styles.mainScrollView}
          contentContainerStyle={styles.scrollViewContent}
        >
          <View style={styles.header}>
            <Image
              source={require("../assets/images/logo_transparent.png")}
              style={styles.logo}
            />
            <View style={styles.iconsContainer}>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => router.push("notification")}
              >
                <Ionicons
                  name="notifications"
                  size={24}
                  color="white"
                />
                <View style={styles.notificationBadge} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => router.push("chatlsit")}
              >
                <Ionicons name="chatbubbles" size={24} color="white" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => router.push("friend")}
              >
                <Ionicons name="person-add" size={24} color="white" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.friendsSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.friendsScrollContainer}
            >
              {friends.length > 0 ? (
                friends
                  .filter((id) => id !== currentUserId)
                  .map((friendId) => {
                    const friendUser = userDetails[friendId];
                    return (
                      <View key={friendId} style={styles.friendItem}>
                        <TouchableOpacity
                          onPress={() =>
                            router.push({
                              pathname: "friendbond",
                              params: {
                                friendName: friendUser?.name,
                                friendId: friendId,
                              },
                            })
                          }
                        >
                          <View style={styles.friendImageContainer}>
                            <LinearGradient
                              colors={["#38b6ff", "#4d9bf5"]}
                              style={styles.friendImageGradient}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                            >
                              <Image
                                source={{
                                  uri:
                                    friendUser?.profilePicture ||
                                    "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
                                }}
                                style={styles.friendImage}
                              />
                            </LinearGradient>
                            {friendUser?.isActive && (
                              <View style={styles.activeBadge} />
                            )}
                          </View>
                          <Text style={styles.friendName} numberOfLines={1}>
                            {friendUser?.name?.split(" ")[0] || "Friend"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })
              ) : (
                <View style={styles.noFriendsContainer}>
                  <Text style={styles.noFriendsText}>No friends yet</Text>
                  <TouchableOpacity
                    style={styles.addFriendsButton}
                    onPress={() => router.push("friend")}
                  >
                    <Text style={styles.addFriendsButtonText}>Add Friends</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>

          <View style={styles.feedContainer}>
            {loading && posts.length === 0 ? (
              <View style={styles.loadingPosts}>
                <ActivityIndicator size="large" color="#38b6ff" />
              </View>
            ) : posts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="pulse-outline" size={60} color="#2F3336" />
                <Text style={styles.emptyText}>No Pulses Yet</Text>
                <Text style={styles.emptySubText}>
                  Connect with friends to see their updates or create your own
                  pulse!
                </Text>
                <TouchableOpacity
                  style={styles.createPulseButton}
                  onPress={() => router.push("create")}
                >
                  <Text style={styles.createPulseButtonText}>Create Pulse</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                renderItem={renderPostItem}
                contentContainerStyle={styles.postsContainer}
                showsVerticalScrollIndicator={false}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                scrollEnabled={false}
                ListFooterComponent={() => (
                  <View style={styles.loadMoreIndicator}>
                    <ActivityIndicator size="small" color="#38b6ff" />
                  </View>
                )}
              />
            )}
          </View>
        </ScrollView>

        <Modal visible={isFullScreen} transparent={true} statusBarTranslucent>
          <View style={styles.fullScreenContainer}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={closeFullScreen}
              hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            >
              <Ionicons name="close" size={30} color="white" />
            </TouchableOpacity>
            {selectedMedia?.mediaType === "image" ? (
              <Image
                source={{ uri: selectedMedia?.mediaURI }}
                style={styles.fullScreenMedia}
                resizeMode="contain"
              />
            ) : (
              <Video
                source={{ uri: selectedMedia?.mediaURI }}
                style={styles.fullScreenMedia}
                resizeMode="contain"
                shouldPlay
                isLooping
                useNativeControls
              />
            )}
          </View>
        </Modal>

        {/* Updated Bottom Navigation */}
        <View style={styles.bottomNavContainer}>
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={styles.navButton}
              onPress={() => router.push("home")}
            >
              <View style={styles.navButtonContent}>
                <Ionicons
                  name="home"
                  size={24}
                  color={router.pathname === "home" ? "black" : "black"}
                />
                <Text
                  style={[
                    styles.navText,
                    router.pathname === "home"
                      ? styles.activeNavText
                      : styles.inactiveNavText,
                  ]}
                >
                  Home
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => router.push("whisper")}
            >
              <View style={styles.navButtonContent}>
                <Feather
                  name="zap"
                  size={24}
                  color={router.pathname === "/alter-ego" ? "black" : "black"}
                />

                <Text
                  style={[
                    styles.navText,
                    router.pathname === "whisper"
                      ? styles.activeNavText
                      : styles.inactiveNavText,
                  ]}
                >
                  AlterEgo
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => router.push("love")}
            >
              <LinearGradient
                colors={["#FF7F50", "#FF6347"]}
                style={styles.mapButtonInner}
              >
                <Feather name="map" size={26} color="white" />
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => router.push("create")}
            >
              <View style={styles.navButtonContent}>
                <Ionicons
                  name="add-circle"
                  size={24}
                  color={router.pathname === "create" ? "black" : "black"}
                />
                <Text
                  style={[
                    styles.navText,
                    router.pathname === "create"
                      ? styles.activeNavText
                      : styles.inactiveNavText,
                  ]}
                >
                  Create
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => router.push("profile")}
            >
              <View style={styles.navButtonContent}>
                <Ionicons
                  name="person-outline"
                  size={24}
                  color={router.pathname === "profile" ? "black" : "black"}
                />
                <Text
                  style={[
                    styles.navText,
                    router.pathname === "profile"
                      ? styles.activeNavText
                      : styles.inactiveNavText,
                  ]}
                >
                  Profile
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000000",
  },
  backgroundGradient: {
    flex: 1,
  },
  mainScrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 80,
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 10 : 20,
    paddingBottom: 15,
    backgroundColor: "transparent",
  },
  logo: {
    width: 50,
    height: 50,
    resizeMode: "contain",
  },
  iconsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: 120,
  },
  iconButton: {
    position: "relative",
  },
  notificationBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ff4757",
  },
  friendsSection: {
    paddingVertical: 15,
    backgroundColor: "transparent",
  },
  sectionTitle: {
    color: "white",
    fontSize: 18,
    fontFamily: "CusBold",
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  friendsScrollContainer: {
    paddingLeft: 20,
    paddingRight: 10,
  },
  friendItem: {
    alignItems: "center",
    marginRight: 20,
    width: 80,
  },
  friendImageContainer: {
    position: "relative",
    marginBottom: 5,
  },
  friendImageGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  },
  friendImage: {
    width: "100%",
    height: "100%",
    borderRadius: 35,
    borderWidth: 2,
    borderColor: "#000",
  },
  activeBadge: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#1dd1a1",
    borderWidth: 2,
    borderColor: "#000",
  },
  friendName: {
    color: "white",
    fontSize: 13,
    fontFamily: "CusMedium",
    textAlign: "center",
  },
  noFriendsContainer: {
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  noFriendsText: {
    color: "#6E767D",
    fontFamily: "Cus",
    marginRight: 10,
  },
  addFriendsButton: {
    backgroundColor: "#38b6ff",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  addFriendsButtonText: {
    color: "white",
    fontFamily: "CusMedium",
    fontSize: 13,
  },
  feedContainer: {
    flex: 1,
    marginTop: 10,
    minHeight: height * 0.6,
  },
  loadingPosts: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 200,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    marginTop: 50,
  },
  emptyText: {
    fontFamily: "CusBold",
    fontSize: 18,
    color: "#fff",
    marginTop: 12,
  },
  emptySubText: {
    fontFamily: "Cus",
    fontSize: 14,
    color: "#6E767D",
    marginTop: 8,
    textAlign: "center",
  },
  createPulseButton: {
    marginTop: 20,
    backgroundColor: "#38b6ff",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  createPulseButtonText: {
    color: "white",
    fontFamily: "CusBold",
    fontSize: 16,
  },
  postsContainer: {
    paddingBottom: 20,
  },
  postContainer: {
    padding: 15,
    marginHorizontal: 15,
    marginVertical: 10,
    backgroundColor: "#121212",
    borderRadius: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  postProfileImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  anonymousProfile: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
    backgroundColor: "#2a2a2a",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  postHeaderText: {
    flex: 1,
    flexDirection: "column",
  },
  postAuthor: {
    color: "#FF7F50",
    fontSize: 16,
    fontFamily: "CusBold",
    marginBottom: 2,
  },
  postPrivateBadge: {
    color: "#5856D6",
    fontFamily: "CusBold",
    fontSize: 14,
  },
  postPublicBadge: {
    color: "#1dd1a1",
    fontFamily: "CusBold",
    fontSize: 14,
  },
  postTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  postTime: {
    color: "lightblue",
    fontSize: 13,
    fontFamily: "Cus",
    marginRight: 8,
  },
  postDate: {
    color: "lightblue",
    fontSize: 13,
    fontFamily: "Cus",
    marginRight: 8,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    color: "lightblue",
    fontSize: 13,
    fontFamily: "Cus",
    marginLeft: 3,
    maxWidth: 120,
  },
  moreButton: {
    padding: 5,
  },
  postText: {
    color: "white",
    fontSize: 15,
    fontFamily: "Cus",
    marginBottom: 12,
    lineHeight: 22,
  },
  mediaContainer: {
    borderRadius: 1,
    overflow: "hidden",
    backgroundColor: "#21262D",
    marginBottom: 12,
  },
  postImage: {
    width: "100%",
    height: 500,
    backgroundColor: "#21262D",
  },
  videoContainer: {
    position: "relative",
  },
  videoPlayButton: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -25,
    marginTop: -25,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  tagItem: {
    backgroundColor: "#1e1e1e",
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  tagText: {
    color: "#38b6ff",
    fontFamily: "Cus",
    fontSize: 12,
  },
  emojiContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#2a2a2a",
  },
  emojiButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
  },
  emoji: {
    fontSize: 18,
  },
  emojiCount: {
    fontSize: 13,
    marginLeft: 4,
    fontFamily: "CusMedium",
  },
  fullScreenContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  closeButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 30,
    right: 20,
    zIndex: 100,
  },
  fullScreenMedia: {
    width: width,
    height: height,
  },
  loadMoreIndicator: {
    paddingVertical: 20,
    alignItems: "center",
  },
  bottomNavContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "lightblue",
    borderTopWidth: 1,
    paddingTop: 5,
    paddingBottom: Platform.OS === "ios" ? 25 : 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  navButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRadius: 10,
  },
  navButtonContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  activeNavText: {
    color: "black",
    fontFamily: "CusMedium",
  },
  inactiveNavText: {
    color: "black",
    fontFamily: "CusMedium",
  },
  navText: {
    fontSize: 12,
    marginTop: 3,
  },
  mapButton: {
    alignItems: "center",
    justifyContent: "center",
    width: 66,
    height: 66,
    borderRadius: 30,
    backgroundColor: "#1A1A1A",
    padding: 3,
    marginBottom: 15,
    marginTop: -20,
    shadowColor: "#FF7F50",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  mapButtonInner: {
    width: "100%",
    height: "100%",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#FF7F50",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});

export default Home;
