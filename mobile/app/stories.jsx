import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  Animated,
  Share,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from './context/AuthContext';
import Header from './components/header';
import { API_BASE_URL } from '../config';

const { width, height } = Dimensions.get('window');

export default function GeneratedStory() {
  const router = useRouter();
  const { token } = useAuth();
  const params = useLocalSearchParams();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [imageGenerationProgress, setImageGenerationProgress] = useState({});
  const scrollRef = useRef(null);
  const pollInterval = useRef(null);

  useEffect(() => {
    const loadStory = async () => {
      try {
        if (params.storyData) {
          const storyData = JSON.parse(params.storyData);
          setStory(storyData);
          
          // If we have story data but it's incomplete, fetch the full story
          if (params.storyId && token && (!storyData.pages || storyData.pages.length === 0)) {
            await fetchFullStory(params.storyId);
          } else {
            setLoading(false);
          }
          
          // Start polling for image updates if images are still generating
          if (storyData.status === 'generating_images') {
            startImagePolling(storyData.id);
          }
          return;
        }
        
        if (params.storyId && token) {
          await fetchFullStory(params.storyId);
        } else {
          throw new Error('Missing story ID');
        }
      } catch (error) {
        console.error('Error loading story:', error);
        Alert.alert('Error', 'Failed to load story');
        router.back();
      }
    };
    
    loadStory();
    
    // Cleanup polling on unmount
    return () => {
      if (pollInterval.current) {
        clearInterval(pollInterval.current);
      }
    };
  }, [params.storyId, params.storyData, token]);

  const fetchFullStory = async (storyId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/stories/${storyId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStory(data.story);
        
        // Start polling if images are still generating
        if (data.story.status === 'generating_images') {
          startImagePolling(data.story._id || data.story.id);
        }
      } else {
        throw new Error('Failed to fetch story');
      }
    } catch (error) {
      console.error('Error fetching full story:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const startImagePolling = (storyId) => {
    console.log('Starting image polling for story:', storyId);
    
    // Poll more frequently for faster updates
    pollInterval.current = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/stories/${storyId}/image-status`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setImageGenerationProgress(data.imageStats);
          
          // Update story with latest page data
          setStory(prevStory => {
            if (!prevStory) return prevStory;
            
            const updatedPages = prevStory.pages.map(prevPage => {
              const updatedPage = data.pages.find(p => p.pageNumber === prevPage.pageNumber);
              return updatedPage || prevPage;
            });
            
            return {
              ...prevStory,
              status: data.status,
              pages: updatedPages
            };
          });
          
          // Stop polling if generation is complete
          if (data.status === 'completed' || data.status === 'completed_with_image_errors') {
            clearInterval(pollInterval.current);
            console.log('Image generation completed');
          }
        }
      } catch (error) {
        console.error('Error polling image status:', error);
      }
    }, 3000); // Poll every 3 seconds for faster updates
  };

  const handleRefresh = async () => {
    if (!story?.id) return;
    
    setRefreshing(true);
    try {
      await fetchFullStory(story.id);
    } catch (error) {
      console.error('Error refreshing story:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `Check out this amazing story I created: "${story?.title}"\n\n${story?.pages?.[0]?.text?.substring(0, 100)}...`,
        title: story?.title || 'My Story',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleRetryImage = async (pageNumber) => {
    if (!story?.id) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/stories/${story.id}/retry-images`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          pageNumbers: [pageNumber]
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        Alert.alert('Retry Started', data.message);
        
        // Refresh the story to get updated status
        handleRefresh();
      } else {
        Alert.alert('Error', 'Failed to retry image generation');
      }
    } catch (error) {
      console.error('Error retrying image:', error);
      Alert.alert('Error', 'Failed to retry image generation');
    }
  };

  const renderImageGenerationStatus = () => {
    if (!story || story.status !== 'generating_images') return null;
    
    const stats = imageGenerationProgress;
    const totalImages = stats.total || (story.pages ? story.pages.length : 0);
    const completedImages = stats.completed || 0;
    const progress = totalImages > 0 ? (completedImages / totalImages) * 100 : 0;
    
    return (
      <View style={styles.generationStatusContainer}>
        <View style={styles.generationHeader}>
          <View style={styles.generationIconContainer}>
            <ActivityIndicator size="small" color="#6A5ACD" />
            <Text style={styles.generationTitle}>Creating magical illustrations...</Text>
          </View>
          <Text style={styles.generationProgress}>
            {completedImages}/{totalImages}
          </Text>
        </View>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.generationSubtitle}>
          Images will appear as they're ready. This may take a few minutes.
        </Text>
      </View>
    );
  };

  const renderPage = (page, index) => (
    <View key={index} style={styles.pageContainer}>
      {/* Page Illustration */}
      <View style={styles.illustrationContainer}>
        {page.imageUrl ? (
          <Image 
            source={{ uri: page.imageUrl }} 
            style={styles.illustrationImage}
            resizeMode="cover"
            onError={(error) => {
              console.error('Image load error:', error);
            }}
          />
        ) : (
          <View style={styles.illustrationPlaceholder}>
            {page.imageStatus === 'pending' ? (
              <>
                <ActivityIndicator size="large" color="#6A5ACD" />
                <Text style={styles.illustrationText}>Creating illustration...</Text>
                <Text style={styles.imagePromptText} numberOfLines={3}>
                  {page.imagePrompt}
                </Text>
              </>
            ) : page.imageStatus === 'failed' ? (
              <>
                <Ionicons name="image-outline" size={60} color="#ccc" />
                <Text style={styles.illustrationText}>Illustration unavailable</Text>
                <TouchableOpacity 
                  style={styles.retryButton}
                  onPress={() => handleRetryImage(page.pageNumber)}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Ionicons name="image-outline" size={60} color="#ccc" />
                <Text style={styles.illustrationText}>Preparing illustration...</Text>
              </>
            )}
          </View>
        )}
        
        {/* Page number overlay */}
        <View style={styles.pageNumberOverlay}>
          <Text style={styles.pageNumber}>{page.pageNumber}</Text>
        </View>
      </View>
      
      {/* Page Content */}
      <View style={styles.contentContainer}>
        <Text style={styles.pageText}>{page.text || 'Loading content...'}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="" showBack={true} onBack={handleBack} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6A5ACD" />
          <Text style={styles.loadingText}>Loading your story...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!story) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="" showBack={true} onBack={handleBack} />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={60} color="#FF6B6B" />
          <Text style={styles.errorText}>Failed to load story</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => router.back()}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="" 
        showBack={true} 
        onBack={handleBack}
        rightComponent={
          <TouchableOpacity onPress={handleShare} style={styles.shareButton}>
            <Ionicons name="share" size={24} color="#6A5ACD" />
          </TouchableOpacity>
        }
      />
      
      <ScrollView 
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6A5ACD']}
            tintColor="#6A5ACD"
          />
        }
      >
        {/* Image Generation Status */}
        {renderImageGenerationStatus()}
        
        {/* Story Title */}
        <View style={styles.titleContainer}>
          <Text style={styles.storyTitle}>{story.title || 'Untitled Story'}</Text>
          <View style={styles.metadataContainer}>
            <View style={styles.metadataItem}>
              <Ionicons name="time" size={16} color="#666" />
              <Text style={styles.metadataText}>
                {story.metadata?.readingTime || 5} min read
              </Text>
            </View>
            <View style={styles.metadataItem}>
              <Ionicons name="book" size={16} color="#666" />
              <Text style={styles.metadataText}>
                {story.pages?.length || 1} pages
              </Text>
            </View>
            <View style={styles.metadataItem}>
              <Ionicons name="person" size={16} color="#666" />
              <Text style={styles.metadataText}>
                Ages {story.ageRange || '3-7'}
              </Text>
            </View>
          </View>
        </View>
        
        {/* All Story Pages - Book Layout */}
        <View style={styles.storyBook}>
          {story.pages && story.pages.length > 0 ? (
            story.pages.map((page, index) => renderPage(page, index))
          ) : (
            <View style={styles.noPagesContainer}>
              <Ionicons name="document" size={60} color="#ccc" />
              <Text style={styles.noPagesText}>No pages available yet</Text>
              <Text style={styles.noPagesSubtext}>
                Your story content is being generated. Please check back soon.
              </Text>
            </View>
          )}
        </View>
        
        {/* Story Details */}
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Story Details</Text>
          {story.characters && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Characters:</Text>
              <Text style={styles.detailValue}>{story.characters}</Text>
            </View>
          )}
          {story.location && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Setting:</Text>
              <Text style={styles.detailValue}>{story.location}</Text>
            </View>
          )}
          {story.theme && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Theme:</Text>
              <Text style={styles.detailValue}>{story.theme}</Text>
            </View>
          )}
        </View>
        
        {/* Action Buttons - Side by Side */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity style={[styles.actionButton, styles.shareButton]} onPress={handleShare}>
            <Ionicons name="share" size={20} color="#FFF" />
            <Text style={styles.actionButtonText}>Share Story</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionButton, styles.myStoriesButton]}
            onPress={() => router.push('/stories')}
          >
            <Ionicons name="library" size={20} color="#6A5ACD" />
            <Text style={[styles.actionButtonText, styles.myStoriesButtonText]}>
              My Stories
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  shareButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  // Loading States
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontFamily: 'Nunito_600SemiBold',
    color: '#FF6B6B',
    marginTop: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#6A5ACD',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
  },
  // Image Generation Status
  generationStatusContainer: {
    backgroundColor: '#F0F8FF',
    marginHorizontal: 20,
    marginVertical: 16,
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#6A5ACD',
  },
  generationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  generationIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  generationTitle: {
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    color: '#6A5ACD',
    marginLeft: 8,
  },
  generationProgress: {
    fontSize: 14,
    fontFamily: 'Nunito_700Bold',
    color: '#6A5ACD',
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#6A5ACD',
    borderRadius: 2,
  },
  generationSubtitle: {
    fontSize: 14,
    fontFamily: 'Nunito_400Regular',
    color: '#666',
  },
  // Title Section
  titleContainer: {
    backgroundColor: '#F8F9FF',
    padding: 20,
    alignItems: 'center',
  },
  storyTitle: {
    fontSize: 28,
    fontFamily: 'Nunito_800ExtraBold',
    color: '#4A4A4A',
    textAlign: 'center',
    marginBottom: 16,
  },
  metadataContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  metadataItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataText: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: '#666',
    marginLeft: 6,
  },
  // Story Book Layout
  storyBook: {
    paddingHorizontal: 20,
  },
  // Enhanced Page Content - Book Style
  pageContainer: {
    marginVertical: 15,
    backgroundColor: '#FFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  illustrationContainer: {
    height: height * 0.5, // Increased height for better image display
    backgroundColor: '#F8F9FF',
    position: 'relative',
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  illustrationPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F0F0F8',
  },
  illustrationText: {
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    color: '#9B7CE8',
    marginTop: 12,
    textAlign: 'center',
  },
  imagePromptText: {
    fontSize: 12,
    fontFamily: 'Nunito_400Regular',
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 16,
  },
  pageNumberOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(106, 90, 205, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pageNumber: {
    fontSize: 14,
    fontFamily: 'Nunito_700Bold',
    color: '#FFF',
  },
  contentContainer: {
    padding: 24,
    backgroundColor: '#FFF',
    minHeight: 120, // Ensure consistent content area
  },
  pageText: {
    fontSize: 18,
    fontFamily: 'Nunito_400Regular',
    color: '#4A4A4A',
    lineHeight: 28,
    textAlign: 'left',
  },
  noPagesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#F8F9FF',
    borderRadius: 16,
    marginVertical: 20,
  },
  noPagesText: {
    fontSize: 18,
    fontFamily: 'Nunito_600SemiBold',
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  noPagesSubtext: {
    fontSize: 14,
    fontFamily: 'Nunito_400Regular',
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  // Details Section
  detailsContainer: {
    marginHorizontal: 20,
    backgroundColor: '#F8F9FF',
    borderRadius: 16,
    padding: 20,
    marginVertical: 20,
  },
  detailsTitle: {
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
    color: '#4A4A4A',
    marginBottom: 16,
  },
  detailItem: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: '#666',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontFamily: 'Nunito_400Regular',
    color: '#4A4A4A',
  },
  // Action Buttons - Side by Side
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#6A5ACD',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  shareButton: {
    backgroundColor: '#6A5ACD',
  },
  myStoriesButton: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#6A5ACD',
  },
  actionButtonText: {
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    marginLeft: 8,
  },
  myStoriesButtonText: {
    color: '#6A5ACD',
  },
});