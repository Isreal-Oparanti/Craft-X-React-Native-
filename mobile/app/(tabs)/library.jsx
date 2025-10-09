import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import Header from '../components/header';
import { API_BASE_URL } from '../../config';

const { width } = Dimensions.get('window');

export default function StoriesLibrary() {
  const router = useRouter();
  const { token } = useAuth();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStories();
  }, []);

  const loadStories = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/stories`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStories(data.stories || []);
      } else {
        throw new Error('Failed to fetch stories');
      }
    } catch (error) {
      console.error('Error loading stories:', error);
      Alert.alert('Error', 'Failed to load your stories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadStories();
  };

  const handleStoryPress = (story) => {
    router.push({
      pathname: 'stories',
      params: {
        storyId: story.id,
        storyData: JSON.stringify(story)
      }
    });
  };

  const handleCreateNew = () => {
    router.push('/create-story');
  };

  const handleDeleteStory = async (storyId, e) => {
    e.stopPropagation(); // Prevent triggering the story press
    
    Alert.alert(
      'Delete Story',
      'Are you sure you want to delete this story?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_BASE_URL}/api/stories/${storyId}`, {
                method: 'DELETE',
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              });

              if (response.ok) {
                // Remove the story from the list
                setStories(stories.filter(story => story.id !== storyId));
                Alert.alert('Success', 'Story deleted successfully');
              } else {
                throw new Error('Failed to delete story');
              }
            } catch (error) {
              console.error('Error deleting story:', error);
              Alert.alert('Error', 'Failed to delete story');
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#4CAF50';
      case 'generating_images':
        return '#FF9800';
      case 'completed_with_image_errors':
        return '#F44336';
      case 'generating':
        return '#2196F3';
      default:
        return '#9E9E9E';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Ready to read';
      case 'generating_images':
        return 'Creating illustrations';
      case 'completed_with_image_errors':
        return 'Some images failed';
      case 'generating':
        return 'Writing story';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="My Stories" showBack={true} onBack={() => router.back()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6A5ACD" />
          <Text style={styles.loadingText}>Loading your stories...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* <Header title="My Stories" showBack={true} onBack={() => router.back()} /> */}
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6A5ACD']}
            tintColor="#6A5ACD"
          />
        }
      >
        {stories.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIllustration}>
              <Ionicons name="book" size={80} color="#E6E6FA" />
              <Text style={styles.emptyTitle}>No stories yet!</Text>
              <Text style={styles.emptySubtitle}>
                Create your first magical story and it will appear here.
              </Text>
              <TouchableOpacity style={styles.createFirstButton} onPress={handleCreateNew}>
                <Ionicons name="sparkles" size={20} color="#FFF" />
                <Text style={styles.createFirstButtonText}>Create Your First Story</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.storiesHeader}>
              <Text style={styles.storiesCount}>
                {stories.length} {stories.length === 1 ? 'Story' : 'Stories'}
              </Text>
              <TouchableOpacity onPress={handleCreateNew} style={styles.addStoryButton}>
                <Ionicons name="add-circle" size={20} color="#6A5ACD" />
                <Text style={styles.addStoryButtonText}>New Story</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.storiesGrid}>
              {stories.map((story) => (
                <TouchableOpacity
                  key={story.id}
                  style={styles.storyCard}
                  onPress={() => handleStoryPress(story)}
                >
                  <View style={styles.storyCardContent}>
                    {/* Story Cover with Image */}
                    <View style={styles.storyCover}>
                      <Image 
                        source={require('../../assets/images/storybook.jpg')} 
                        style={styles.coverImage}
                        resizeMode="contain"
                      />
                      
                      {/* Centered Title Overlay */}
                      <View style={styles.titleOverlay}>
                        <Text style={styles.overlayTitle} numberOfLines={2}>
                          {story.title}
                        </Text>
                        <View style={styles.authorContainer}>
                          <Text style={styles.authorText}>By You</Text>
                        </View>
                      </View>
                      
                      {/* Status Badge */}
                      {/* <View style={[styles.statusBadge, { backgroundColor: getStatusColor(story.status) }]}>
                        <Text style={styles.statusText}>{getStatusText(story.status)}</Text>
                      </View> */}
                    </View>

                    {/* Story Details */}
                    <View style={styles.storyDetails}>
                      <View style={styles.storyMeta}>
                        <View style={styles.metaItem}>
                          <Ionicons name="book" size={14} color="#666" />
                          <Text style={styles.metaText}>{story.pageCount || 0} pages</Text>
                        </View>
                        
                        <View style={styles.metaItem}>
                          <Ionicons name="time" size={14} color="#666" />
                          <Text style={styles.metaText}>{story.readingTime || 5} min read</Text>
                        </View>
                      </View>
                      
                      <Text style={styles.storyDate}>
                        Created {formatDate(story.createdAt)}
                      </Text>
                      
                      {story.characters && (
                        <Text style={styles.storyCharacters} numberOfLines={1}>
                          Characters: {story.characters}
                        </Text>
                      )}
                    </View>

                    {/* Delete Button */}
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={(e) => handleDeleteStory(story.id, e)}
                    >
                      <Ionicons name="trash" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    fontFamily: 'Nunito_600SemiBold',
    color: '#6A5ACD',
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  createButton: {
    padding: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 400,
  },
  emptyIllustration: {
    alignItems: 'center',
    padding: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontFamily: 'Nunito_800ExtraBold',
    color: '#4A4A4A',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    fontFamily: 'Nunito_400Regular',
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  createFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6A5ACD',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 30,
    shadowColor: '#6A5ACD',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  createFirstButtonText: {
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    color: '#FFF',
    marginLeft: 8,
  },
  storiesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  storiesCount: {
    fontSize: 20,
    fontFamily: 'Nunito_700Bold',
    color: '#4A4A4A',
  },
  addStoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0FF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  addStoryButtonText: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: '#6A5ACD',
    marginLeft: 4,
  },
  storiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  storyCard: {
    width: width > 500 ? '48%' : '100%',
    marginBottom: 10,
    backgroundColor: '#FFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  storyCardContent: {
    position: 'relative',
  },
  storyCover: {
    height: 300, // Fixed height for consistency
    backgroundColor: '#F8F9FF',
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  titleOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
     backgroundColor: 'rgba(0, 0, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    // padding: 10,
  },
  overlayTitle: {
    fontSize: 20,
    fontFamily: 'Nunito_800ExtraBold',
    color: '#FFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  authorContainer: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  authorText: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: 'rgba(255, 255, 255, 0.9)',
    fontStyle: 'italic',
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
    color: '#FFF',
  },
  storyDetails: {
    padding: 16,
  },
  storyTitle: {
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
    color: '#4A4A4A',
    marginBottom: 8,
    lineHeight: 24,
  },
  storyMeta: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  metaText: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
    color: '#666',
    marginLeft: 4,
  },
  storyDate: {
    fontSize: 12,
    fontFamily: 'Nunito_400Regular',
    color: '#999',
    marginBottom: 4,
  },
  storyCharacters: {
    fontSize: 12,
    fontFamily: 'Nunito_400Regular',
    color: '#666',
    fontStyle: 'italic',
  },
  deleteButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
});