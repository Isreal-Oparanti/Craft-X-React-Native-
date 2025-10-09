import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';

export default function CreateStory() {
  const router = useRouter();
  const [storyTitle, setStoryTitle] = useState('');
  const [storyPrompt, setStoryPrompt] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');

  const genres = [
    { id: 'adventure', name: 'Adventure', icon: 'compass', color: '#FF6B6B' },
    { id: 'fantasy', name: 'Fantasy', icon: 'sparkles', color: '#6A5ACD' },
    { id: 'mystery', name: 'Mystery', icon: 'search', color: '#4ECDC4' },
    { id: 'comedy', name: 'Comedy', icon: 'happy', color: '#FFE066' },
    { id: 'scifi', name: 'Sci-Fi', icon: 'planet', color: '#9B7CE8' },
    { id: 'fairy-tale', name: 'Fairy Tale', icon: 'flower', color: '#FF9A9A' },
  ];

  const handleGenreSelect = (genreId) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedGenre(genreId);
  };

  const handleCreateStory = () => {
    if (!storyTitle.trim()) {
      Alert.alert('Missing Title', 'Please enter a title for your story.');
      return;
    }

    if (!storyPrompt.trim()) {
      Alert.alert('Missing Prompt', 'Please describe what your story should be about.');
      return;
    }

    if (!selectedGenre) {
      Alert.alert('Missing Genre', 'Please select a genre for your story.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // TODO: Implement story creation with AI
    Alert.alert(
      'Story Creation Started!',
      `Creating "${storyTitle}" in the ${genres.find(g => g.id === selectedGenre)?.name} genre...`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {/* Title Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Story Title</Text>
            <TextInput
              style={styles.titleInput}
              placeholder="Enter your story title..."
              placeholderTextColor="#999"
              value={storyTitle}
              onChangeText={setStoryTitle}
              maxLength={100}
            />
          </View>

          {/* Genre Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Choose a Genre</Text>
            <View style={styles.genreGrid}>
              {genres.map((genre) => (
                <TouchableOpacity
                  key={genre.id}
                  style={[
                    styles.genreCard,
                    selectedGenre === genre.id && styles.genreCardSelected
                  ]}
                  onPress={() => handleGenreSelect(genre.id)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.genreIcon, { backgroundColor: genre.color }]}>
                    <Ionicons name={genre.icon} size={24} color="#FFF" />
                  </View>
                  <Text style={[
                    styles.genreText,
                    selectedGenre === genre.id && styles.genreTextSelected
                  ]}>
                    {genre.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Story Prompt */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Story Description</Text>
            <TextInput
              style={styles.promptInput}
              placeholder="Describe your story idea... What should happen? Who are the characters? Where does it take place?"
              placeholderTextColor="#999"
              value={storyPrompt}
              onChangeText={setStoryPrompt}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              maxLength={500}
            />
            <Text style={styles.characterCount}>
              {storyPrompt.length}/500 characters
            </Text>
          </View>

          {/* Create Button */}
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateStory}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#6A5ACD', '#8A69D4']}
              style={styles.createButtonGradient}
            >
              <Ionicons name="create" size={20} color="#FFF" />
              <Text style={styles.createButtonText}>Create My Story</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  content: {
    flexGrow: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A4A4A',
    marginBottom: 12,
  },
  // Title Input
  titleInput: {
    backgroundColor: '#F8F9FF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#4A4A4A',
    borderWidth: 1,
    borderColor: '#E6E6FA',
  },
  // Genre Selection
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  genreCard: {
    width: '48%',
    backgroundColor: '#F8F9FF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  genreCardSelected: {
    borderColor: '#6A5ACD',
    backgroundColor: '#FFF',
  },
  genreIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  genreText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A4A4A',
  },
  genreTextSelected: {
    color: '#6A5ACD',
  },
  // Prompt Input
  promptInput: {
    backgroundColor: '#F8F9FF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#4A4A4A',
    borderWidth: 1,
    borderColor: '#E6E6FA',
    minHeight: 120,
  },
  characterCount: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 4,
  },
  // Create Button
  createButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 20,
    shadowColor: '#6A5ACD',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFF',
    marginLeft: 8,
  },
});