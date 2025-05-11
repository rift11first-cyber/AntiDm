import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  TextInput, 
  StyleSheet, 
  Image, 
  Dimensions, 
  Alert, 
  FlatList,
  StatusBar,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Video } from 'expo-av';
import { useFonts } from 'expo-font';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, firestore } from './firebase'; // Adjust the path as needed
import { getAuth } from "firebase/auth";
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

const CreatePost = () => {
  const [postContent, setPostContent] = useState('');
  const [mediaType, setMediaType] = useState('');
  const [mediaURI, setMediaURI] = useState('');
  const [postVisibility, setPostVisibility] = useState('public');
  const [galleryMedia, setGalleryMedia] = useState([]);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMedia, setIsFetchingMedia] = useState(true);
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState([]);
  const [currentTag, setCurrentTag] = useState('');
  const videoRef = useRef(null);
  
  const navigation = useNavigation();
  const router = useRouter();
  
  const [fontsLoaded] = useFonts({
    "Cus": require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    "CusBold": require("../assets/fonts/Quicksand/static/Quicksand-Bold.ttf"),
  });

  useEffect(() => {
    requestPermissionsAndFetchMedia();
  }, []);

  const requestPermissionsAndFetchMedia = async () => {
    setIsFetchingMedia(true);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required', 
          'Please grant access to your media library to create a pulse.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        await fetchGalleryMedia();
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to access your media library.');
    } finally {
      setIsFetchingMedia(false);
    }
  };

  const fetchGalleryMedia = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: false,
        allowsMultipleSelection: true,
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets.length > 0) {
        setGalleryMedia(result.assets);
        // Auto-select the first media item
        handleMediaSelect(0, result.assets[0]);
      } else {
        // User canceled, go back
        router.back();
      }
    } catch (error) {
      console.error('Error fetching media:', error);
      Alert.alert('Error', 'Failed to load media from your gallery.');
    }
  };

  const handleMediaSelect = (index, media = null) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const selectedMedia = media || galleryMedia[index];
    setMediaURI(selectedMedia.uri);
    setMediaType(selectedMedia.type === 'video' ? 'video' : 'image');
    setSelectedMediaIndex(index);
  };

  const addTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTags([...tags, currentTag.trim()]);
      setCurrentTag('');
    }
  };

  const removeTag = (tagToRemove) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleCreatePost = async () => {
    if (!mediaURI) {
      Alert.alert('Select Media', 'Please select a photo or video for your pulse.');
      return;
    }

    const auth = getAuth();
    const user = auth.currentUser;

    if (!user) {
      Alert.alert('Sign In Required', 'You must be logged in to create a pulse.');
      return;
    }

    try {
      setIsLoading(true);
      
      const postData = {
        content: postContent.trim(),
        mediaType: mediaType,
        mediaURI: mediaURI,
        userId: user.uid,
        visibility: postVisibility,
        timestamp: serverTimestamp(),
        location: location.trim() || null,
        tags: tags.length > 0 ? tags : [],
        likes: 0,
        comments: 0,
      };

      if (postVisibility === 'private') {
        const expirationTime = new Date();
        expirationTime.setHours(expirationTime.getHours() + 24);
        postData.expirationTime = expirationTime;
      }

      const docRef = await addDoc(collection(firestore, 'pulse'), postData);
      console.log('Document written with ID: ', docRef.id);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      setTimeout(() => {
        setIsLoading(false);
        router.push('home');
      }, 500);
    } catch (e) {
      console.error('Error adding document: ', e);
      setIsLoading(false);
      Alert.alert('Post Failed', 'There was an error creating your pulse. Please try again.');
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#5856D6" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
          hitSlop={{ top: 15, right: 15, bottom: 15, left: 15 }}
        >
          <Ionicons name="close" size={26} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Pulse</Text>
        <TouchableOpacity 
          style={[
            styles.postButton, 
            (!mediaURI || isLoading) && styles.disabledButton
          ]} 
          onPress={handleCreatePost}
          disabled={!mediaURI || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.postButtonText}>Post</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {isFetchingMedia ? (
          <View style={styles.loadingMediaContainer}>
            <ActivityIndicator size="large" color="#5856D6" />
            <Text style={styles.loadingText}>Loading your media...</Text>
          </View>
        ) : (
          <>
            {/* Media Preview */}
            {mediaURI && (
              <View style={styles.mediaPreviewContainer}>
                <View style={styles.mediaPreview}>
                  {mediaType === 'image' ? (
                    <Image 
                      source={{ uri: mediaURI }} 
                      style={styles.previewImage} 
                      resizeMode="cover"
                    />
                  ) : (
                    <Video
                      ref={videoRef}
                      source={{ uri: mediaURI }}
                      style={styles.previewVideo}
                      useNativeControls
                      resizeMode="cover"
                      isLooping
                      shouldPlay={true}
                      isMuted={true}
                    />
                  )}
                  <TouchableOpacity 
                    style={styles.changeMediaButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setMediaURI('');
                      setSelectedMediaIndex(null);
                    }}
                  >
                    <Ionicons name="refresh-outline" size={18} color="white" />
                    <Text style={styles.changeMediaText}>Change</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Media Gallery */}
            {!mediaURI && galleryMedia.length > 0 && (
              <View style={styles.galleryContainer}>
                <Text style={styles.sectionTitle}>Select Media</Text>
                <FlatList
                  data={galleryMedia}
                  keyExtractor={(item, index) => index.toString()}
                  numColumns={3}
                  renderItem={({ item, index }) => (
                    <TouchableOpacity 
                      style={[
                        styles.galleryItemContainer,
                        selectedMediaIndex === index && styles.selectedMediaItem
                      ]}
                      onPress={() => handleMediaSelect(index)}
                      activeOpacity={0.7}
                    >
                      {item.type === 'video' ? (
                        <View style={styles.videoContainer}>
                          <Image 
                            source={{ uri: item.uri }} 
                            style={styles.galleryImage} 
                          />
                          <View style={styles.videoIndicator}>
                            <Ionicons name="play" size={16} color="white" />
                          </View>
                        </View>
                      ) : (
                        <Image 
                          source={{ uri: item.uri }} 
                          style={styles.galleryImage} 
                        />
                      )}
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {/* Post Content */}
            {mediaURI && (
              <>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.contentInput}
                    placeholder="Write a caption..."
                    placeholderTextColor="#8B949E"
                    value={postContent}
                    onChangeText={setPostContent}
                    multiline
                    maxLength={500}
                  />
                  <Text style={styles.characterCount}>
                    {postContent.length}/500
                  </Text>
                </View>

                {/* Location */}
                <View style={styles.locationContainer}>
                  <Ionicons name="location-outline" size={18} color="#8B949E" />
                  <TextInput
                    style={styles.locationInput}
                    placeholder="Add location"
                    placeholderTextColor="#8B949E"
                    value={location}
                    onChangeText={setLocation}
                  />
                </View>

                {/* Tags */}
                <View style={styles.tagsContainer}>
                  <Ionicons name="pricetag-outline" size={18} color="#8B949E" />
                  <View style={styles.tagsInputContainer}>
                    <TextInput
                      style={styles.tagInput}
                      placeholder="Add tags"
                      placeholderTextColor="#8B949E"
                      value={currentTag}
                      onChangeText={setCurrentTag}
                      onSubmitEditing={addTag}
                      returnKeyType="done"
                    />
                    {currentTag.trim() && (
                      <TouchableOpacity onPress={addTag}>
                        <Ionicons name="add-circle" size={20} color="#5856D6" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Tags List */}
                {tags.length > 0 && (
                  <View style={styles.tagsList}>
                    {tags.map((tag, index) => (
                      <TouchableOpacity 
                        key={index} 
                        style={styles.tag}
                        onPress={() => removeTag(tag)}
                      >
                        <Text style={styles.tagText}>#{tag}</Text>
                        <Ionicons name="close-circle" size={16} color="#8B949E" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Post Visibility */}
                <View style={styles.visibilitySection}>
                  <Text style={styles.sectionTitle}>Post Visibility</Text>
                  <View style={styles.visibilityButtons}>
                    <TouchableOpacity
                      style={[
                        styles.visibilityButton, 
                        postVisibility === 'public' && styles.selectedVisibilityButton
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPostVisibility('public');
                      }}
                    >
                      <Ionicons 
                        name="globe-outline" 
                        size={22} 
                        color={postVisibility === 'public' ? '#FFF' : '#8B949E'} 
                      />
                      <Text style={[
                        styles.visibilityButtonText,
                        postVisibility === 'public' && styles.selectedVisibilityText
                      ]}>
                        Public
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.visibilityButton, 
                        postVisibility === 'private' && styles.selectedVisibilityButton
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPostVisibility('private');
                      }}
                    >
                      <Ionicons 
                        name="time-outline" 
                        size={22} 
                        color={postVisibility === 'private' ? '#FFF' : '#8B949E'} 
                      />
                      <Text style={[
                        styles.visibilityButtonText,
                        postVisibility === 'private' && styles.selectedVisibilityText
                      ]}>
                        24h Only
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.visibilityButton, 
                        postVisibility === 'anonymous' && styles.selectedVisibilityButton
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPostVisibility('anonymous');
                      }}
                    >
                      <Ionicons 
                        name="eye-off-outline" 
                        size={22} 
                        color={postVisibility === 'anonymous' ? '#FFF' : '#8B949E'} 
                      />
                      <Text style={[
                        styles.visibilityButtonText,
                        postVisibility === 'anonymous' && styles.selectedVisibilityText
                      ]}>
                        Anonymous
                      </Text>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.visibilityDescription}>
                    {postVisibility === 'public' && (
                      <Text style={styles.visibilityDescText}>
                        <Ionicons name="information-circle-outline" size={16} color="#8B949E" /> 
                        {' '}Your pulse will be visible to everyone.
                      </Text>
                    )}
                    {postVisibility === 'private' && (
                      <Text style={styles.visibilityDescText}>
                        <Ionicons name="information-circle-outline" size={16} color="#8B949E" /> 
                        {' '}Your pulse will disappear after 24 hours.
                      </Text>
                    )}
                    {postVisibility === 'anonymous' && (
                      <Text style={styles.visibilityDescText}>
                        <Ionicons name="information-circle-outline" size={16} color="#8B949E" /> 
                        {' '}Your name won't be shown with this pulse.
                      </Text>
                    )}
                  </View>
                </View>
              </>
            )}
          </>
        )}
        
        {/* Bottom spacer */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D1117',
  },
  loadingMediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: height * 0.5,
  },
  loadingText: {
    marginTop: 12,
    color: '#8B949E',
    fontFamily: 'Cus',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? height * 0.06 : height * 0.04,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#161B22',
    borderBottomWidth: 1,
    borderBottomColor: '#30363D',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    color: 'white',
    fontFamily: 'CusBold',
  },
  postButton: {
    backgroundColor: '#5856D6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  disabledButton: {
    backgroundColor: '#30363D',
  },
  postButtonText: {
    fontSize: 15,
    color: 'white',
    fontFamily: 'CusBold',
  },
  content: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    color: 'white',
    fontFamily: 'CusBold',
    marginBottom: 12,
    marginTop: 6,
    paddingHorizontal: 16,
  },
  galleryContainer: {
    marginTop: 12,
  },
  galleryItemContainer: {
    width: width / 3 - 12,
    height: width / 3 - 12,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedMediaItem: {
    borderColor: '#5856D6',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  videoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  videoIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPreviewContainer: {
    width: '100%',
    height: width,
    backgroundColor: '#21262D',
  },
  mediaPreview: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewVideo: {
    width: '100%',
    height: '100%',
  },
  changeMediaButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  changeMediaText: {
    color: 'white',
    fontFamily: 'Cus',
    fontSize: 14,
    marginLeft: 4,
  },
  inputContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#30363D',
  },
  contentInput: {
    fontFamily: 'Cus',
    fontSize: 16,
    color: 'white',
    minHeight: 80,
  },
  characterCount: {
    alignSelf: 'flex-end',
    color: '#8B949E',
    fontFamily: 'Cus',
    fontSize: 12,
    marginTop: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#30363D',
  },
  locationInput: {
    flex: 1,
    fontFamily: 'Cus',
    fontSize: 16,
    color: 'white',
    marginLeft: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#30363D',
  },
  tagsInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  tagInput: {
    flex: 1,
    fontFamily: 'Cus',
    fontSize: 16,
    color: 'white',
  },
  tagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#21262D',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    color: '#58A6FF',
    fontFamily: 'Cus',
    fontSize: 14,
    marginRight: 6,
  },
  visibilitySection: {
    paddingVertical: 16,
  },
  visibilityButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  visibilityButton: {
    flex: 1,
    padding: 12,
    backgroundColor: '#21262D',
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
  },
  selectedVisibilityButton: {
    backgroundColor: '#5856D6',
  },
  visibilityButtonText: {
    fontSize: 14,
    color: '#8B949E',
    fontFamily: 'Cus',
    marginTop: 8,
  },
  selectedVisibilityText: {
    color: 'white',
    fontFamily: 'CusBold',
  },
  visibilityDescription: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  visibilityDescText: {
    color: '#8B949E',
    fontFamily: 'Cus',
    fontSize: 14,
    lineHeight: 20,
  },
});

export default CreatePost;