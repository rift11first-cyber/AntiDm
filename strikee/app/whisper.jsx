import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Easing,
  Dimensions,
  FlatList
} from 'react-native';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  onSnapshot,
  orderBy
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firestore } from './firebase';
import * as Font from 'expo-font';

const { width, height } = Dimensions.get('window');

// Initialize Firebase Auth
const auth = getAuth();

// Load custom font
async function loadFonts() {
  await Font.loadAsync({
    'Quicksand-Regular': require('../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf'),
    'Quicksand-Bold': require('../assets/fonts/Quicksand/static/Quicksand-Bold.ttf'),
    'Quicksand-Medium': require('../assets/fonts/Quicksand/static/Quicksand-Medium.ttf'),
    'Quicksand-SemiBold': require('../assets/fonts/Quicksand/static/Quicksand-SemiBold.ttf'),
  });
}

loadFonts();

const steps = [
  'name', 
  'vibe', 
  'traits', 
  'postingStyle', 
  'languageTone', 
  'friendInteraction', 
  'dmEnergy', 
  'flaws', 
  'languages'
];

const fieldSuggestions = {
  name: ['Shadow', 'Echo', 'Nova', 'Zenith', 'Vortex', 'Mirage', 'Phantom', 'Riddle'],
  vibe: ['Chaotic', 'Aesthetic', 'Mysterious', 'Intellectual', 'Savage', 'Chill', 'Whimsical', 'Nostalgic'],
  traits: ['Creative, Bold, Empathetic, Witty', 'Analytical, Quiet, Observant, Deep', 'Energetic, Social, Charismatic, Spontaneous', 'Logical, Detail-oriented, Practical, Reserved'],
  postingStyle: ['Cryptic quotes', 'Long thoughtful threads', 'Memes and humor', 'Art and visuals', 'Personal stories', 'News commentary'],
  languageTone: ['Poetic', 'Direct', 'Sarcastic', 'Philosophical', 'Scientific', 'Casual'],
  friendInteraction: ['Supportive cheerleader', 'Brutally honest', 'Always joking', 'Deep conversations', 'Minimal but meaningful'],
  dmEnergy: ['Quick replies', 'Voice notes', 'Long thoughtful messages', 'Reacts more than replies', 'Disappears for days'],
  flaws: ['Overthinks everything', 'Too blunt', 'Ghosts sometimes', 'Sarcastic to a fault', 'Too trusting'],
  languages: ['english', 'hinglish', 'tanglish', 'teluguish', 'malayalenglish', 'kanglish', 'benglish', 'punjlish']
};

const languageOptions = [
  { value: 'english', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'tanglish', label: 'Tanglish' },
  { value: 'teluguish', label: 'Teluguish' },
  { value: 'malayalenglish', label: 'Malayalenglish' },
  { value: 'kanglish', label: 'Kanglish' },
  { value: 'benglish', label: 'Benglish' },
  { value: 'punjlish', label: 'Punjlish' },
];

const AlterEgoCreatorScreen = () => {
  // User and registration state
  const [user, setUser] = useState(null);
  const [registered, setRegistered] = useState(false);
  const [loadingCheck, setLoadingCheck] = useState(true);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  
  // Creation state
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedLanguages, setSelectedLanguages] = useState(['english']);
  const [progressAnim] = useState(new Animated.Value(0));
  const [buttonScale] = useState(new Animated.Value(1));
  
  // Form data
  const [formData, setFormData] = useState({
    name: '',
    vibe: '',
    traits: '',
    postingStyle: '',
    languageTone: '',
    friendInteraction: '',
    dmEnergy: '',
    flaws: '',
    languages: 'english',
    userId: '', // Will be set to current user's UID
  });

  // Chat state
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [alterEgoId, setAlterEgoId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef();

  // Load fonts, check auth state, and registration status on mount
  useEffect(() => {
    const initialize = async () => {
      await loadFonts();
      setFontsLoaded(true);
      
      // Set up auth state listener
      const unsubscribeAuth = auth.onAuthStateChanged(async (currentUser) => {
        if (currentUser) {
          setUser(currentUser);
          
          try {
            // Check if user already has an alter ego
            const q = query(
              collection(firestore, 'alterEgos'),
              where('userId', '==', currentUser.uid)
            );
            
            const querySnapshot = await getDocs(q);
            
            if (!querySnapshot.empty) {
              // User already has an alter ego
              const egoData = querySnapshot.docs[0].data();
              const egoId = querySnapshot.docs[0].id;
              
              setFormData(egoData);
              setAlterEgoId(egoId);
              setRegistered(true);
              
              // Store locally
              await AsyncStorage.setItem('currentAlterEgo', JSON.stringify({
                id: egoId,
                ...egoData
              }));
            }
          } catch (error) {
            console.error("Error checking alter ego:", error);
          } finally {
            setLoadingCheck(false);
          }
        } else {
          setLoadingCheck(false);
        }
      });
      
      return () => unsubscribeAuth();
    };
    
    initialize();
  }, []);

  // Animation for progress bar
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: ((currentStep + 1) / steps.length) * 100,
      duration: 500,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false
    }).start();
  }, [currentStep]);

  // Chat messages subscription
  useEffect(() => {
    if (!alterEgoId) return;

    const unsubscribe = onSnapshot(
      query(
        collection(firestore, 'alterEgos', alterEgoId, 'messages'),
        orderBy('createdAt', 'asc')
      ),
      (snapshot) => {
        const updatedMessages = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setMessages(updatedMessages);
        
        // Scroll to bottom when new message arrives
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );

    return () => unsubscribe();
  }, [alterEgoId]);

  const stepPrompts = {
    name: "👤 What's your Alter Ego name?",
    vibe: "🌈 What's the main vibe?",
    traits: '🧬 Define 4-5 key traits:',
    postingStyle: '🎨 Posting style?',
    languageTone: '🗣️ Language tone?',
    friendInteraction: '👯 Friend interactions?',
    dmEnergy: '📩 DM energy?',
    flaws: '😈 Fun flaws? (Optional)',
    languages: '🌐 Languages to speak?',
  };

  const stepHelperText = {
    name: 'Choose something memorable',
    vibe: 'Sets the overall mood',
    traits: 'What makes them unique?',
    postingStyle: 'How they share content',
    languageTone: 'Their voice and attitude',
    friendInteraction: 'How they treat friends',
    dmEnergy: 'Private message personality',
    flaws: 'Imperfections add character!',
    languages: 'Select languages they use',
  };

  const handleInputChange = (text) => {
    setFormData({ ...formData, [steps[currentStep]]: text });
  };

  const toggleLanguageSelection = (language) => {
    setSelectedLanguages(prev => {
      let updated;
      if (prev.includes(language)) {
        updated = prev.filter(lang => lang !== language);
        if (updated.length === 0) updated = ['english'];
      } else {
        updated = [...prev, language];
      }
      setFormData({ ...formData, languages: updated.join(', ') });
      return updated;
    });
  };

  const handleSuggestionSelect = (suggestion) => {
    setFormData({ ...formData, [steps[currentStep]]: suggestion });
    setShowSuggestions(false);
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true
      }),
      Animated.timing(buttonScale, {
        toValue: 1.05,
        duration: 100,
        useNativeDriver: true
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true
      })
    ]).start();
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const validateCurrentStep = () => {
    const value = formData[steps[currentStep]];
    if ((!value || value.trim() === '') && steps[currentStep] !== 'flaws') {
      Alert.alert("Required Field", `Please enter a value for ${steps[currentStep]}`);
      return false;
    }
    return true;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    
    animateButton();
    
    if (currentStep === steps.length - 1) {
      await createAlterEgo();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const createAlterEgo = async () => {
    if (!user) {
      Alert.alert("Authentication Required", "You need to be signed in to create an alter ego.");
      return;
    }

    setLoading(true);
    try {
      // Check if name exists (globally)
      const nameQuery = query(
        collection(firestore, 'alterEgos'),
        where('name', '==', formData.name)
      );
      const nameSnapshot = await getDocs(nameQuery);

      if (!nameSnapshot.empty) {
        Alert.alert("Name Taken", "This alter ego name already exists. Please choose another.");
        return;
      }

      // Check if user already has an alter ego
      const userQuery = query(
        collection(firestore, 'alterEgos'),
        where('userId', '==', user.uid)
      );
      const userSnapshot = await getDocs(userQuery);

      if (!userSnapshot.empty) {
        Alert.alert("Limit Reached", "You can only create one alter ego per account.");
        return;
      }

      // Add to Firestore with user ID
      const docRef = await addDoc(collection(firestore, 'alterEgos'), {
        ...formData,
        userId: user.uid,
        createdAt: serverTimestamp()
      });

      // Store locally
      await AsyncStorage.setItem('currentAlterEgo', JSON.stringify({
        id: docRef.id,
        ...formData,
        userId: user.uid
      }));

      // Set the alter ego ID and activate chat
      setAlterEgoId(docRef.id);
      setRegistered(true);

      // Add welcome message
      await addDoc(collection(firestore, 'alterEgos', docRef.id, 'messages'), {
        text: generateWelcomeMessage(formData),
        createdAt: serverTimestamp(),
        isAlterEgo: true
      });

    } catch (error) {
      console.error("Creation error:", error);
      Alert.alert("Error", "Failed to create alter ego. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const generateWelcomeMessage = (egoData) => {
    const greetings = {
      chaotic: `Hey! I'm ${egoData.name}. Ready to cause some chaos? 😈`,
      aesthetic: `Hello, I'm ${egoData.name}. Let's make things beautiful. ✨`,
      mysterious: `...you've found me. I'm ${egoData.name}.`,
      intellectual: `Greetings. I'm ${egoData.name}. Let's discuss meaningful things.`,
      savage: `What's up? ${egoData.name} here. Don't waste my time.`,
      chill: `Yo, it's ${egoData.name}. What's good?`,
      whimsical: `Hi hi! ✨ ${egoData.name} at your service! Let's have fun!`,
      nostalgic: `Hello again... I'm ${egoData.name}. Reminds me of the old days.`
    };
    
    return greetings[egoData.vibe.toLowerCase()] || `Hi, I'm ${egoData.name}. Nice to meet you!`;
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !alterEgoId) return;

    const userMessage = newMessage;
    setNewMessage('');
    
    try {
      // Add user message
      await addDoc(collection(firestore, 'alterEgos', alterEgoId, 'messages'), {
        text: userMessage,
        createdAt: serverTimestamp(),
        isAlterEgo: false
      });

      // Show typing indicator
      setIsTyping(true);
      
      // Generate context-aware response after a short delay
      setTimeout(async () => {
        const response = await generateResponse(userMessage, formData);
        
        await addDoc(collection(firestore, 'alterEgos', alterEgoId, 'messages'), {
          text: response,
          createdAt: serverTimestamp(),
          isAlterEgo: true
        });
        
        setIsTyping(false);
      }, 1500 + Math.random() * 1000); // Random typing delay for realism

    } catch (error) {
      console.error("Error sending message:", error);
      setIsTyping(false);
    }
  };

  const generateResponse = async (message, egoData) => {
    // First, analyze the user's message
    const messageAnalysis = analyzeMessage(message);
    
    // Then generate a response based on the alter ego's personality
    return craftPersonalityResponse(message, messageAnalysis, egoData);
  };

  const analyzeMessage = (message) => {
    const lowerMessage = message.toLowerCase();
    
    return {
      isQuestion: lowerMessage.endsWith('?') || 
                 lowerMessage.startsWith('what') || 
                 lowerMessage.startsWith('how') || 
                 lowerMessage.startsWith('why') || 
                 lowerMessage.startsWith('when') || 
                 lowerMessage.startsWith('who'),
      isGreeting: lowerMessage.includes('hi') || 
                 lowerMessage.includes('hello') || 
                 lowerMessage.includes('hey') || 
                 lowerMessage.includes('vanakkam'),
      isStatement: !lowerMessage.endsWith('?') && 
                  !lowerMessage.startsWith('what') && 
                  !lowerMessage.startsWith('how') && 
                  !lowerMessage.startsWith('why'),
      containsEmotion: lowerMessage.includes('!') || 
                      lowerMessage.includes('happy') || 
                      lowerMessage.includes('sad') || 
                      lowerMessage.includes('excited') || 
                      lowerMessage.includes('angry'),
      length: message.length
    };
  };

  const craftPersonalityResponse = (message, analysis, egoData) => {
    const { vibe, traits, postingStyle, languageTone, friendInteraction, dmEnergy } = egoData;
    const { isQuestion, isGreeting, isStatement, containsEmotion, length } = analysis;
    
    // Vibe-specific responses
    const vibeResponses = {
      chaotic: [
        `LOL ${message}? Let's turn this upside down!`,
        `Why follow rules when we can ${message} differently?`,
        `Chaos mode activated! ${message.toUpperCase()}!!!`
      ],
      aesthetic: [
        `✨ ${message} ✨ (so beautiful)`,
        `Let me paint this thought for you... ${message}`,
        `This deserves a visual... imagine ${message} but more aesthetic`
      ],
      mysterious: [
        `Hmm... ${message}. There's more to this than meets the eye.`,
        `Interesting you mention that... ${message} connects to something deeper.`,
        `I could tell you about ${message}, but some secrets are better kept.`
      ],
      intellectual: [
        `From a logical perspective, ${message} presents several considerations.`,
        `Analyzing ${message}... initial assessment suggests multiple interpretations.`,
        `The philosophical implications of ${message} are quite profound.`
      ],
      savage: [
        `${message}? Really? That's basic.`,
        `Let me be real with you... ${message} is kinda weak.`,
        `Bruh. ${message}? Do better.`
      ],
      chill: [
        `Yeah, ${message} sounds cool.`,
        `No stress, just ${message.toLowerCase()}.`,
        `Whatever works, man. ${message} is fine I guess.`
      ],
      whimsical: [
        `✨🌈 ${message} 🌈✨ but make it magical!`,
        `Imagine if ${message} but with unicorns!`,
        `Twist! ${message} but backwards and sparkly!`
      ],
      nostalgic: [
        `${message}... reminds me of simpler times.`,
        `Back in the day, ${message.toLowerCase()} meant something different.`,
        `Ah, ${message}. Takes me back...`
      ]
    };
    
    // Interaction style responses
    const interactionResponses = {
      'Supportive cheerleader': [
        `You got this! ${message} is just the beginning!`,
        `Amazing! ${message} shows how far you've come!`,
        `YES! ${message.toUpperCase()}! KEEP GOING!`
      ],
      'Brutally honest': [
        `Truth time: ${message} is problematic because...`,
        `Let's be real: ${message} needs work.`,
        `Honest opinion? ${message} could be better.`
      ],
      'Always joking': [
        `${message}... that's what she said! 😂`,
        `Why did the chicken cross the road? To ${message.toLowerCase()}!`,
        `Knock knock. Who's there? ${message}!`
      ],
      'Deep conversations': [
        `${message} makes me think about life's bigger questions.`,
        `Let's explore what ${message} really means on a deeper level.`,
        `Beyond the surface, ${message} represents...`
      ],
      'Minimal but meaningful': [
        `${message}. I see.`,
        `Hmm. ${message}.`,
        `...${message}...`
      ]
    };
    
    // DM energy responses
    const dmResponses = {
      'Quick replies': [
        `${message} - yup!`,
        `Got it! ${message}`,
        `On it! ${message}`
      ],
      'Voice notes': [
        `[Imagine this as a voice note] ${message}`,
        `🎤 ${message} (would send voice but text will do)`,
        `*recording* ${message} *send*`
      ],
      'Long thoughtful messages': [
        `${message} is an interesting point that deserves a thorough response. Let me break it down...`,
        `About ${message.toLowerCase()} - there are several layers to consider here. First...`,
        `Your message about ${message.toLowerCase()} prompts a detailed reply. Here are my thoughts...`
      ],
      'Reacts more than replies': [
        `👍 to ${message}`,
        `❤️ ${message}`,
        `😂 ${message}`
      ],
      'Disappears for days': [
        `${message}... (seen 3d ago)`,
        `Sorry for late reply! ${message}`,
        `*returns after vanishing* You mentioned ${message.toLowerCase()}?`
      ]
    };
    
    // Language tone responses
    const toneResponses = {
      Poetic: [
        `Like ${message.toLowerCase()}, a whisper in the wind...`,
        `${message}, a sonnet waiting to be written.`,
        `Metaphorically speaking, ${message.toLowerCase()} is...`
      ],
      Direct: [
        `${message}. That's it.`,
        `Clear answer: ${message}`,
        `No fluff: ${message}`
      ],
      Sarcastic: [
        `Oh wow, ${message}. How original.`,
        `Sure, ${message}. Because that always works.`,
        `${message}? What a brilliant observation.`
      ],
      Philosophical: [
        `Does ${message.toLowerCase()} truly exist if we don't perceive it?`,
        `The essence of ${message.toLowerCase()} lies in its being.`,
        `To ${message.toLowerCase()} is to engage with existence itself.`
      ],
      Scientific: [
        `Studies show that ${message.toLowerCase()} has a p-value of <0.05.`,
        `Hypothesis: ${message}. Testing now.`,
        `Peer-reviewed research confirms ${message.toLowerCase()}.`
      ],
      Casual: [
        `Yeah, ${message.toLowerCase()} is pretty cool I guess.`,
        `Lol ${message}`,
        `${message} - no big deal.`
      ]
    };
    
    // Determine response type based on message analysis
    let responseType;
    if (isGreeting) {
      responseType = 'greeting';
    } else if (isQuestion) {
      responseType = 'question';
    } else {
      responseType = 'statement';
    }
    
    // Combine all response possibilities
    const possibleResponses = [
      ...(vibeResponses[vibe] || []),
      ...(interactionResponses[friendInteraction] || []),
      ...(dmResponses[dmEnergy] || []),
      ...(toneResponses[languageTone] || [])
    ];
    
    // If we have responses for this vibe, use them
    if (vibeResponses[vibe] && vibeResponses[vibe].length > 0) {
      // Filter responses that match the message type
      const filteredResponses = possibleResponses.filter(response => {
        if (responseType === 'greeting') {
          return response.includes('hi') || response.includes('hello') || response.includes('hey');
        } else if (responseType === 'question') {
          return response.includes('?') || response.toLowerCase().includes('answer') || 
                 response.toLowerCase().includes('consider') || response.toLowerCase().includes('think');
        } else {
          return true;
        }
      });
      
      // If we have filtered responses, pick one randomly
      if (filteredResponses.length > 0) {
        return filteredResponses[Math.floor(Math.random() * filteredResponses.length)];
      }
      
      // Otherwise pick any random response from this vibe
      return possibleResponses[Math.floor(Math.random() * possibleResponses.length)];
    }
    
    // Fallback responses
    const fallbacks = {
      greeting: [
        `Hey there! ${message}`,
        `Hi! ${message}`,
        `Hello! ${message}`
      ],
      question: [
        `Interesting question about ${message.toLowerCase()}. Let me think...`,
        `Hmm, ${message.toLowerCase()}? That depends.`,
        `About ${message.toLowerCase()}... there are several perspectives.`
      ],
      statement: [
        `${message}. I see.`,
        `Yeah, ${message.toLowerCase()}.`,
        `Hmm. ${message}.`
      ]
    };
    
    return fallbacks[responseType][Math.floor(Math.random() * fallbacks[responseType].length)];
  };

  // ... (keep all the existing render methods and styles the same)

  const renderSuggestions = () => {
    if (!showSuggestions) return null;
    
    return (
      <View style={styles.suggestionsContainer}>
        {fieldSuggestions[steps[currentStep]].map((suggestion, index) => (
          <TouchableOpacity 
            key={index}
            style={[
              styles.suggestionChip,
              formData[steps[currentStep]] === suggestion && styles.selectedSuggestionChip
            ]}
            onPress={() => handleSuggestionSelect(suggestion)}
          >
            <Text style={[
              styles.suggestionText,
              formData[steps[currentStep]] === suggestion && styles.selectedSuggestionText
            ]}>
              {suggestion}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };
  
  const renderLanguageSelection = () => {
    if (steps[currentStep] !== 'languages') return null;
    
    return (
      <View style={styles.languageSelectionContainer}>
        {languageOptions.map((language) => (
          <TouchableOpacity
            key={language.value}
            style={[
              styles.languageChip,
              selectedLanguages.includes(language.value) && styles.selectedLanguageChip
            ]}
            onPress={() => toggleLanguageSelection(language.value)}
          >
            <Text style={[
              styles.languageChipText,
              selectedLanguages.includes(language.value) && styles.selectedLanguageChipText
            ]}>
              {language.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderCreationForm = () => (
    <View style={styles.creationContainer}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Create Your Alter Ego</Text>
          <Text style={styles.subtitle}>Craft your digital persona</Text>
        </View>

        <View style={styles.progressBarContainer}>
          <Animated.View 
            style={[
              styles.progressBar,
              { width: progressAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%']
              })}
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          Step {currentStep + 1} of {steps.length}
        </Text>

        <View style={styles.card}>
          <View style={styles.promptContainer}>
            <Text style={styles.promptText}>
              {stepPrompts[steps[currentStep]]}
            </Text>
            <Text style={styles.helperText}>
              {stepHelperText[steps[currentStep]]}
            </Text>
          </View>

          {steps[currentStep] !== 'languages' ? (
            <View style={styles.inputContainer}>
              <TextInput
                placeholder={`Enter ${steps[currentStep]}...`}
                placeholderTextColor="#8e8e93"
                value={formData[steps[currentStep]]}
                onChangeText={handleInputChange}
                style={styles.input}
                multiline={true}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                blurOnSubmit={true}
              />
              <TouchableOpacity
                style={styles.suggestionButton}
                onPress={() => setShowSuggestions(!showSuggestions)}
              >
                <Icon 
                  name={showSuggestions ? "lightbulb" : "lightbulb-outline"} 
                  size={24} 
                  color="#FF7F50" 
                />
              </TouchableOpacity>
            </View>
          ) : null}

          {renderSuggestions()}
          {renderLanguageSelection()}
        </View>

        <View style={styles.buttonContainer}>
          {currentStep > 0 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={handlePrevious}
              disabled={loading}
            >
              <Icon name="arrow-back" size={22} color="#fff" />
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}

          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity
              style={[
                styles.nextButton,
                currentStep > 0 ? { flex: 1 } : { width: '100%' }
              ]}
              onPress={handleNext}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.nextButtonText}>
                    {currentStep === steps.length - 1 ? "Create Alter Ego" : "Next"}
                  </Text>
                  <Icon 
                    name={currentStep === steps.length - 1 ? "auto-awesome" : "arrow-forward"} 
                    size={22} 
                    color="#fff" 
                    style={{ marginLeft: 5 }} 
                  />
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );

  const renderChat = () => (
    <View style={styles.chatContainer}>
      <View style={styles.chatHeader}>
        <TouchableOpacity 
          style={styles.backToCreationButton}
          onPress={() => setRegistered(false)}
        >
          <Icon name="arrow-back" size={24} color="#FF7F50" />
          <Text style={styles.backToCreationText}>Edit Alter Ego</Text>
        </TouchableOpacity>
        <Text style={styles.chatTitle}>{formData.name}</Text>
        <View style={[styles.vibeIndicator, { backgroundColor: getVibeColor(formData.vibe) }]} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[
            styles.messageBubble,
            item.isAlterEgo ? styles.alterEgoMessage : styles.userMessage
          ]}>
            <Text style={styles.messageText}>{item.text}</Text>
            <Text style={styles.messageTime}>
              {item.createdAt?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        )}
        contentContainerStyle={styles.messagesContainer}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListFooterComponent={
          isTyping ? (
            <View style={[styles.messageBubble, styles.alterEgoMessage]}>
              <Text style={styles.messageText}>Typing...</Text>
            </View>
          ) : null
        }
      />

      <View style={styles.messageInputContainer}>
        <TextInput
          style={styles.messageInput}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder={`Message ${formData.name}...`}
          placeholderTextColor="#8e8e93"
          multiline
          onSubmitEditing={handleSendMessage}
        />
        <TouchableOpacity 
          style={styles.sendButton}
          onPress={handleSendMessage}
          disabled={!newMessage.trim()}
        >
          <Icon 
            name="send" 
            size={24} 
            color={newMessage.trim() ? "#FF7F50" : "#8e8e93"} 
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  const getVibeColor = (vibe) => {
    const vibeColors = {
      chaotic: '#FF5252',
      aesthetic: '#FF4081',
      mysterious: '#7C4DFF',
      intellectual: '#448AFF',
      savage: '#FF9100',
      chill: '#4CAF50',
      whimsical: '#00BCD4',
      nostalgic: '#9C27B0'
    };
    return vibeColors[vibe.toLowerCase()] || '#FF7F50';
  };

  if (!fontsLoaded || loadingCheck) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF7F50" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}
      >
        {registered ? renderChat() : renderCreationForm()}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#121212',
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#121212'
  },
  creationContainer: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  chatContainer: {
    flex: 1,
    backgroundColor: '#1E1E1E',
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
    minHeight: '100%',
  },
  header: {
    marginBottom: 25,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontFamily: 'Quicksand-Bold',
    color: '#FF7F50',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Quicksand-Medium',
    color: '#f5f5f7',
    textAlign: 'center',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#2c2c2e',
    borderRadius: 4,
    marginTop: 20,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#FF7F50',
    borderRadius: 4,
  },
  progressText: {
    textAlign: 'center',
    color: '#f5f5f7',
    fontSize: 12,
    fontFamily: 'Quicksand-Regular',
    marginTop: 5,
  },
  card: {
    backgroundColor: '#252525',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  promptContainer: {
    marginVertical: 10,
  },
  promptText: {
    fontSize: 20,
    fontFamily: 'Quicksand-SemiBold',
    color: '#f5f5f7',
    marginBottom: 5,
  },
  helperText: {
    fontSize: 14,
    fontFamily: 'Quicksand-Regular',
    color: '#8e8e93',
    marginBottom: 15,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    position: 'relative',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#2c2c2e',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    fontFamily: 'Quicksand-Regular',
    backgroundColor: '#2E2E2E',
    minHeight: 50,
    maxHeight: 150,
    color: '#f5f5f7',
    textAlignVertical: 'top',
  },
  suggestionButton: {
    position: 'absolute',
    right: 15,
    backgroundColor: '#2c2c2e',
    padding: 5,
    borderRadius: 20,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
    justifyContent: 'center',
  },
  suggestionChip: {
    backgroundColor: '#2c2c2e',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  selectedSuggestionChip: {
    backgroundColor: '#FF7F50',
    borderColor: '#FF7F50',
  },
  suggestionText: {
    color: '#f5f5f7',
    fontFamily: 'Quicksand-Medium',
  },
  selectedSuggestionText: {
    color: '#121212',
    fontFamily: 'Quicksand-SemiBold',
  },
  languageSelectionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
    justifyContent: 'center',
  },
  languageChip: {
    backgroundColor: '#2c2c2e',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  selectedLanguageChip: {
    backgroundColor: '#FF7F50',
    borderColor: '#FF7F50',
  },
  languageChipText: {
    color: '#f5f5f7',
    fontFamily: 'Quicksand-Medium',
  },
  selectedLanguageChipText: {
    color: '#121212',
    fontFamily: 'Quicksand-SemiBold',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 25,
    gap: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2c2c2e',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2c2c2e',
  },
  backButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontFamily: 'Quicksand-SemiBold',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF7F50',
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 12,
    shadowColor: '#FF7F50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextButtonText: {
    color: '#121212',
    fontFamily: 'Quicksand-Bold',
    fontSize: 16,
  },
  // Chat styles
  chatHeader: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#2c2c2e',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#252525',
  },
  backToCreationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  backToCreationText: {
    color: '#FF7F50',
    marginLeft: 5,
    fontFamily: 'Quicksand-SemiBold',
  },
  chatTitle: {
    color: '#f5f5f7',
    fontFamily: 'Quicksand-Bold',
    fontSize: 18,
    flex: 1,
  },
  vibeIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: 10,
  },
  messagesContainer: {
    padding: 15,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF7F50',
    borderTopRightRadius: 0,
  },
  alterEgoMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#2c2c2e',
    borderTopLeftRadius: 0,
  },
  messageText: {
    color: '#f5f5f7',
    fontSize: 16,
    fontFamily: 'Quicksand-Regular',
  },
  messageTime: {
    color: 'rgba(245, 245, 247, 0.6)',
    fontSize: 10,
    fontFamily: 'Quicksand-Regular',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  messageInputContainer: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#2c2c2e',
    alignItems: 'center',
    backgroundColor: '#252525',
  },
  messageInput: {
    flex: 1,
    backgroundColor: '#2c2c2e',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: '#f5f5f7',
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#2c2c2e',
    fontFamily: 'Quicksand-Regular',
  },
  sendButton: {
    marginLeft: 10,
    padding: 10,
  },
});
// ... (keep all the existing styles the same)

export default AlterEgoCreatorScreen;