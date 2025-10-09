  import React, { useState, useCallback, useRef, useEffect } from 'react';
  import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform, Animated, Dimensions } from 'react-native';
  import { Ionicons } from '@expo/vector-icons';
  import { useRouter } from 'expo-router';
  import { useAuth } from '../context/AuthContext';
  import { API_BASE_URL } from '../../config';
  import Header from '../components/header';

  const { width } = Dimensions.get('window');

  export default function CreateStory() {
    const router = useRouter();
    const { user, token } = useAuth();
    const [storyPrompt, setStoryPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);
    const [showExtraDetails, setShowExtraDetails] = useState(false);
    const [characters, setCharacters] = useState('');
    const [location, setLocation] = useState('');
    const [storyTheme, setStoryTheme] = useState('');
    const [artStyle, setArtStyle] = useState('');
    const [storyLength, setStoryLength] = useState('');
    const [ageRange, setAgeRange] = useState('3-7');
    const [modalVisible, setModalVisible] = useState(false);
    const [modalType, setModalType] = useState('');
    
    // Animation value with useRef to prevent re-renders
    const generatingProgress = useRef(new Animated.Value(0)).current;
    const animationRef = useRef(null);

    const characterSuggestions = [
      { text: 'A fox and its friends', emoji: '🦊' },
      { text: 'A curious bunny', emoji: '🐰' },
      { text: 'A wise owl', emoji: '🦉' },
      { text: 'A brave lion', emoji: '🦁' },
      { text: 'A magical unicorn', emoji: '🦄' },
      { text: 'A friendly dragon', emoji: '🐉' }
    ];

    const locationSuggestions = [
      { text: 'Magical forest', emoji: '🌲' },
      { text: 'Enchanted castle', emoji: '🏰' },
      { text: 'Under the sea', emoji: '🌊' },
      { text: 'Cozy village', emoji: '🏘️' },
      { text: 'Space adventure', emoji: '🚀' },
      { text: 'Secret garden', emoji: '🌺' }
    ];

    const themeOptions = [
      { id: 'adventure', name: 'Adventure', icon: 'compass', color: '#FF6B6B' },
      { id: 'fantasy', name: 'Fantasy', icon: 'sparkles', color: '#6A5ACD' },
      { id: 'mystery', name: 'Mystery', icon: 'search', color: '#4ECDC4' },
      { id: 'comedy', name: 'Comedy', icon: 'happy', color: '#FFE066' },
      { id: 'scifi', name: 'Sci-Fi', icon: 'planet', color: '#9B7CE8' },
      { id: 'fairy-tale', name: 'Fairy Tale', icon: 'flower', color: '#FF9A9A' },
    ];

    const artStyleOptions = ['Cartoon', 'Realistic', 'Watercolor', '3D Animation'];
    const lengthOptions = ['Short (1-2 pages)', 'Medium (3-5 pages)', 'Long (6+ pages)'];
    const ageOptions = ['3-5', '5-7', '7-10'];

    // Cleanup animation on unmount
    useEffect(() => {
      return () => {
        if (animationRef.current) {
          animationRef.current.stop();
        }
      };
    }, []);

    // Memoized event handlers
    const handleSelectOption = useCallback((option) => {
      switch (modalType) {
        case 'theme':
          setStoryTheme(option.name);
          setModalVisible(false);
          break;
        case 'artStyle':
          setArtStyle(option);
          setModalVisible(false);
          break;
        case 'length':
          setStoryLength(option);
          setModalVisible(false);
          break;
        case 'age':
          setAgeRange(option);
          setModalVisible(false);
          break;
      }
    }, [modalType]);

    const handleSelectSuggestion = useCallback((suggestion, type) => {
      if (type === 'characters') {
        setCharacters(suggestion);
      } else if (type === 'location') {
        setLocation(suggestion);
      }
    }, []);

    const handleBack = useCallback(() => {
      router.back();
    }, [router]);

    const showModal = useCallback((type) => {
      setModalType(type);
      setModalVisible(true);
    }, []);

    const startGeneratingAnimation = useCallback(() => {
      // Stop any existing animation first
      if (animationRef.current) {
        animationRef.current.stop();
      }
      
      animationRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(generatingProgress, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(generatingProgress, {
            toValue: 0,
            duration: 100,
            useNativeDriver: true,
          }),
        ])
      );
      
      animationRef.current.start();
    }, [generatingProgress]);

    const handleGenerateStory = useCallback(async () => {
    console.log('Generate Story button pressed');
    
    if (isGenerating || isNavigating) return;

    if (!storyPrompt.trim()) {
      Alert.alert('Missing Prompt', 'Please enter a story prompt');
      return;
    }

    if (!token) {
      Alert.alert('Authentication Required', 'Please log in to create stories');
      return;
    }

    setIsGenerating(true);
    startGeneratingAnimation();

    try {
      // Test the connection first
      const healthCheck = await fetch(`${API_BASE_URL}/api/health`);
      if (!healthCheck.ok) {
        throw new Error('Server is not responding');
      }

      const fullUrl = `${API_BASE_URL}/api/stories/create`;
      console.log('Full URL being requested:', fullUrl);
      
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: storyPrompt,
          characters: characters,
          location: location,
          theme: storyTheme,
          artStyle: artStyle,
          length: storyLength || 'Medium (3-5 pages)',
          ageRange: ageRange
        }),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        // Handle different error statuses
        if (response.status === 404) {
          throw new Error('Server route not found. Please check server configuration.');
        } else if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        } else {
          throw new Error(`Server error: ${response.status}`);
        }
      }

      const data = await response.json();
      console.log('Response data:', data);

      if (animationRef.current) {
        animationRef.current.stop();
      }

      if (data.success && !isNavigating) {
        setIsNavigating(true);
        router.push({
          pathname: '/stories',
          params: { 
            storyId: data.story.id,
            title: data.story.title,
            storyData: JSON.stringify(data.story)
          }
        });
      } else {
        Alert.alert('Generation Failed', data.error || 'Failed to generate story. Please try again.');
      }
    } catch (error) {
      console.error('Error generating story:', error);
      
      if (animationRef.current) {
        animationRef.current.stop();
      }
      
      Alert.alert('Error', error.message || 'Please check your connection and try again.');
    } finally {
      setIsGenerating(false);
    }
  }, [storyPrompt, characters, location, storyTheme, artStyle, storyLength, ageRange, token, isGenerating, isNavigating, router, startGeneratingAnimation]);

    const renderSuggestionChip = useCallback((item, type) => (
      <TouchableOpacity
        key={`${type}-${item.text}`}
        style={[
          styles.suggestionChip,
          (type === 'characters' && characters === item.text) ||
          (type === 'location' && location === item.text) 
            ? styles.suggestionChipSelected : {}
        ]}
        onPress={() => handleSelectSuggestion(item.text, type)}
      >
        <Text style={styles.suggestionEmoji}>{item.emoji}</Text>
        <Text style={[
          styles.suggestionChipText,
          (type === 'characters' && characters === item.text) ||
          (type === 'location' && location === item.text)
            ? styles.suggestionChipTextSelected : {}
        ]}>
          {item.text}
        </Text>
      </TouchableOpacity>
    ), [characters, location, handleSelectSuggestion]);

    const renderThemeOption = useCallback((item) => (
      <TouchableOpacity
        key={item.id}
        style={[
          styles.themeCard,
          storyTheme === item.name && styles.themeCardSelected
        ]}
        onPress={() => handleSelectOption(item)}
        activeOpacity={0.8}
      >
        <View style={[styles.themeIcon, { backgroundColor: item.color }]}>
          <Ionicons name={item.icon} size={24} color="#FFF" />
        </View>
        <Text style={[
          styles.themeText,
          storyTheme === item.name && styles.themeTextSelected
        ]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    ), [storyTheme, handleSelectOption]);

    const renderModalOption = useCallback((item) => (
      <TouchableOpacity
        key={item}
        style={styles.modalOption}
        onPress={() => handleSelectOption(item)}
      >
        <Text style={styles.modalOptionText}>{item}</Text>
      </TouchableOpacity>
    ), [handleSelectOption]);

    return (
      <SafeAreaView style={styles.container}>

        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Characters Section */}
            <View style={styles.charactersContainer}>
              <View style={styles.character}>
                <View style={[styles.characterCircle, { backgroundColor: '#FFD700' }]}>
                  <Text style={styles.characterEmoji}>🦁</Text>
                </View>
              </View>
              <View style={styles.character}>
                <View style={[styles.characterCircle, { backgroundColor: '#90EE90' }]}>
                  <Text style={styles.characterEmoji}>🐸</Text>
                </View>
              </View>
            </View>
            
            {/* Title Section */}
            <View style={styles.titleSection}>
              <Text style={styles.title}>Create your story</Text>
              <Text style={styles.subtitle}>What kind of story would you like to tell?</Text>
            </View>
            
            {/* Story Input */}
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter your story idea..."
                placeholderTextColor="#999"
                value={storyPrompt}
                onChangeText={setStoryPrompt}
                multiline
                textAlignVertical="top"
              />
            </View>
            
            {/* Toggle Extra Details */}
            <TouchableOpacity 
              style={styles.toggleDetails}
              onPress={() => setShowExtraDetails(!showExtraDetails)}
            >
              <Text style={styles.toggleDetailsText}>
                {showExtraDetails ? 'Hide' : 'Show'} extra details
              </Text>
              <Ionicons 
                name={showExtraDetails ? 'chevron-up' : 'chevron-down'} 
                size={20} 
                color="#6A5ACD" 
              />
            </TouchableOpacity>
            
            {showExtraDetails && (
              <View style={styles.extraDetails}>
                {/* Characters Selection */}
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Who are the main characters?</Text>
                  <TextInput
                    style={styles.detailInput}
                    placeholder="Enter main characters..."
                    value={characters}
                    onChangeText={setCharacters}
                  />
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.suggestionsContainer}
                  >
                    {characterSuggestions.map(item => renderSuggestionChip(item, 'characters'))}
                  </ScrollView>
                </View>
                
                {/* Location Selection */}
                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Where does this take place?</Text>
                  <TextInput
                    style={styles.detailInput}
                    placeholder="Enter location..."
                    value={location}
                    onChangeText={setLocation}
                  />
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.suggestionsContainer}
                  >
                    {locationSuggestions.map(item => renderSuggestionChip(item, 'location'))}
                  </ScrollView>
                </View>
                
                {/* Two-column section for dropdowns */}
                <View style={styles.twoColumnSection}>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Story theme</Text>
                    <TouchableOpacity 
                      style={styles.dropdown}
                      onPress={() => showModal('theme')}
                    >
                      <Text style={styles.dropdownText}>
                        {storyTheme || 'Select'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Art style</Text>
                    <TouchableOpacity 
                      style={styles.dropdown}
                      onPress={() => showModal('artStyle')}
                    >
                      <Text style={styles.dropdownText}>
                        {artStyle || 'Select'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                  </View>
                </View>
                
                {/* Two-column section for dropdowns */}
                <View style={styles.twoColumnSection}>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Story length</Text>
                    <TouchableOpacity 
                      style={styles.dropdown}
                      onPress={() => showModal('length')}
                    >
                      <Text style={styles.dropdownText}>
                        {storyLength || 'Select'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.column}>
                    <Text style={styles.detailLabel}>Reader's age range</Text>
                    <TouchableOpacity 
                      style={styles.dropdown}
                      onPress={() => showModal('age')}
                    >
                      <Text style={styles.dropdownText}>
                        {ageRange || 'Select'}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="#666" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
            
            {/* Generate Story Button */}
            <TouchableOpacity 
              style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
              onPress={handleGenerateStory}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <View style={styles.generatingContainer}>
                  <View style={styles.magicContainer}>
                    <Animated.View
                      style={[
                        styles.magicWand,
                        {
                          transform: [{
                            rotate: generatingProgress.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0deg', '360deg'],
                            }),
                          }],
                        },
                      ]}
                    >
                      <Text style={styles.wandEmoji}>✨</Text>
                    </Animated.View>
                    <Text style={styles.generatingText}>Creating magic...</Text>
                  </View>
                  <View style={styles.progressBarContainer}>
                    <Animated.View
                      style={[
                        styles.progressBar,
                        {
                          transform: [{
                            scaleX: generatingProgress.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, 1],
                            }),
                          }],
                        },
                      ]}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <Text style={styles.generateButtonText}>Generate Story</Text>
                  <Ionicons name="sparkles" size={20} color="#FFF" />
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
        
        {/* Modal for selecting options */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {modalType === 'theme' ? 'Select Theme' : 
                  modalType === 'artStyle' ? 'Select Art Style' :
                  modalType === 'length' ? 'Select Story Length' : 'Select Age Range'}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#4A4A4A" />
                </TouchableOpacity>
              </View>
              
              {modalType === 'theme' ? (
                <ScrollView contentContainerStyle={styles.themeGrid}>
                  {themeOptions.map(item => renderThemeOption(item))}
                </ScrollView>
              ) : (
                <ScrollView>
                  {(modalType === 'artStyle' ? artStyleOptions :
                    modalType === 'length' ? lengthOptions : ageOptions).map(item => renderModalOption(item))}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#FFF',
    },
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 40,
    },
    // Characters Section
    charactersContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: 40,
      marginTop: 20,
    },
    character: {
      marginHorizontal: 20,
    },
    characterCircle: {
      width: 80,
      height: 80,
      borderRadius: 40,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 5,
    },
    characterEmoji: {
      fontSize: 40,
    },
    // Title Section
    titleSection: {
      alignItems: 'center',
      marginBottom: 30,
    },
    title: {
      fontSize: 32,
      fontFamily: 'Nunito_800ExtraBold',
      color: '#4A4A4A',
      textAlign: 'center',
      marginBottom: 10,
    },
    subtitle: {
      fontSize: 18,
      fontFamily: 'Nunito_400Regular',
      color: '#666',
      textAlign: 'center',
      lineHeight: 24,
    },
    // Input Section
    inputContainer: {
      backgroundColor: '#F8F9FF',
      borderRadius: 16,
      borderWidth: 1,
      borderColor: '#E6E6FA',
      padding: 16,
      marginBottom: 20,
      shadowColor: '#6A5ACD',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    input: {
      fontSize: 16,
      fontFamily: 'Nunito_400Regular',
      color: '#4A4A4A',
      minHeight: 120,
      maxHeight: 200,
    },
    // Toggle Details
    toggleDetails: {
      flexDirection: 'row',
      alignItems: 'left',
      justifyContent: 'left',
      marginBottom: 15,
    },
    toggleDetailsText: {
      fontSize: 16,
      fontFamily: 'Nunito_600SemiBold',
      color: '#6A5ACD',
      marginRight: 10,
    },
    // Extra Details
    extraDetails: {
      marginBottom: 30,
    },
    detailSection: {
      marginBottom: 20,
    },
    detailLabel: {
      fontSize: 16,
      fontFamily: 'Nunito_700Bold',
      color: '#4A4A4A',
      marginBottom: 8,
    },
    detailInput: {
      backgroundColor: '#F8F9FF',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E6E6FA',
      fontSize: 16,
      fontFamily: 'Nunito_400Regular',
      color: '#4A4A4A',
      marginBottom: 12,
    },
    // Suggestion Chips
    suggestionsContainer: {
      paddingHorizontal: 2,
      gap: 8,
    },
    suggestionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#F8F9FF',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 20,
      marginRight: 8,
      borderWidth: 1,
      borderColor: '#E6E6FA',
      shadowColor: '#6A5ACD',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    suggestionChipSelected: {
      backgroundColor: '#6A5ACD',
      borderColor: '#6A5ACD',
    },
    suggestionEmoji: {
      fontSize: 16,
      marginRight: 6,
    },
    suggestionChipText: {
      fontSize: 14,
      fontFamily: 'Nunito_600SemiBold',
      color: '#4A4A4A',
    },
    suggestionChipTextSelected: {
      color: '#FFF',
    },
    twoColumnSection: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    column: {
      width: '48%',
    },
    dropdown: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#F8F9FF',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E6E6FA',
    },
    dropdownText: {
      fontSize: 16,
      fontFamily: 'Nunito_400Regular',
      color: '#4A4A4A',
    },
    // Generate Button
    generateButton: {
      backgroundColor: '#6A5ACD',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 18,
      paddingHorizontal: 24,
      borderRadius: 30,
      shadowColor: '#6A5ACD',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 5,
      marginBottom: 40,
      minHeight: 56,
    },
    generateButtonDisabled: {
      backgroundColor: '#9B7CE8',
    },
    generateButtonText: {
      fontSize: 18,
      fontFamily: 'Nunito_600SemiBold',
      color: '#FFF',
      marginRight: 10,
    },
    // Generation Animation - FIXED: No width property in animated styles
    generatingContainer: {
      alignItems: 'center',
      flex: 1,
    },
    magicContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    magicWand: {
      marginRight: 8,
    },
    wandEmoji: {
      fontSize: 20,
    },
    generatingText: {
      fontSize: 16,
      fontFamily: 'Nunito_600SemiBold',
      color: '#FFF',
    },
    progressBarContainer: {
      width: width - 100,
      height: 3,
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      borderRadius: 1.5,
      overflow: 'hidden',
    },
    progressBar: {
      height: '100%',
      backgroundColor: '#FFF',
      borderRadius: 1.5,
      width: '100%',
      transformOrigin: 'left',
    },
    // Modal
    modalContainer: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
      backgroundColor: '#FFF',
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      padding: 20,
      maxHeight: '80%',
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontFamily: 'Nunito_700Bold',
      color: '#4A4A4A',
    },
    modalOption: {
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#F0F0F0',
    },
    modalOptionText: {
      fontSize: 16,
      fontFamily: 'Nunito_400Regular',
      color: '#4A4A4A',
    },
    // Theme Grid
    themeGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      paddingBottom: 20,
    },
    themeCard: {
      width: '48%',
      backgroundColor: '#F8F9FF',
      borderRadius: 12,
      padding: 16,
      alignItems: 'center',
      marginBottom: 12,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    themeCardSelected: {
      borderColor: '#6A5ACD',
      backgroundColor: '#FFF',
    },
    themeIcon: {
      width: 50,
      height: 50,
      borderRadius: 25,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 8,
    },
    themeText: {
      fontSize: 14,
      fontFamily: 'Nunito_600SemiBold',
      color: '#4A4A4A',
    },
    themeTextSelected: {
      color: '#6A5ACD',
    },
  });