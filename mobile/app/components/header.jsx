import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Platform, 
  StatusBar, 
  Modal, 
  Animated, 
  Dimensions,
  SafeAreaView,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'expo-router';

const { width, height } = Dimensions.get('window');

export default function Header({ 
  title = 'Craft X', 
  showBack = false, 
  onBack,
  rightComponent,
  backgroundColor = '#FFF',
  textColor = '#6A5ACD' // Changed default to purple
}) {
  const { user, signout } = useAuth();
  const router = useRouter();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));

  const toggleSidebar = () => {
    if (sidebarVisible) {
      // Hide sidebar
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        setSidebarVisible(false);
      });
    } else {
      // Show sidebar
      setSidebarVisible(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleMenuItemPress = (action) => {
    toggleSidebar();
    setTimeout(() => {
      switch (action) {
        case 'stories':
          router.push('/(tabs)/stories');
          break;
        case 'favorites':
          router.push('/favorites');
          break;
        case 'subscription':
          router.push('/subscription');
          break;
        case 'settings':
          router.push('/settings');
          break;
        case 'help':
          router.push('/help');
          break;
        case 'logout':
          handleLogout();
          break;
        default:
          console.log(`${action} - Coming soon!`);
      }
    }, 300);
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          onPress: () => {
            signout();
            router.replace('/auth');
          }, 
          style: 'destructive' 
        },
      ]
    );
  };

  const handleUserProfilePress = () => {
    router.push('/profile');
  };

  const getUserName = () => {
    if (user?.name && user.name !== user?.email?.split('@')[0]) {
      return user.name;
    }
    if (user?.email) {
      return user.email.split('@')[0];
    }
    return 'User';
  };

  const getUserEmoji = () => {
    const emojis = ['😊', '🌟', '🎨', '📚', '✨', '🎭', '🌈', '🎪', '🦄', '🎯'];
    if (user?.email) {
      const index = user.email.charCodeAt(0) % emojis.length;
      return emojis[index];
    }
    return '😊';
  };

  const menuItems = [
    { id: 'stories', icon: 'library', title: 'My Stories', color: '#6A5ACD' },
    { id: 'favorites', icon: 'heart', title: 'Favorites', color: '#FF6B6B' },
    { id: 'subscription', icon: 'star', title: 'Subscription', color: '#FFD700' },
    { id: 'settings', icon: 'settings', title: 'Settings', color: '#4ECDC4' },
    { id: 'help', icon: 'help-circle', title: 'Help & Support', color: '#9B7CE8' },
  ];

  return (
    <>
      <SafeAreaView style={[styles.safeArea, { backgroundColor }]}>
        <StatusBar barStyle="dark-content" backgroundColor={backgroundColor} />
        <View style={[styles.header, { backgroundColor }]}>
          {/* Left Side - Hamburger or Back */}
          <View style={styles.leftSection}>
            {showBack ? (
              <TouchableOpacity onPress={onBack} style={styles.actionButton}>
                <Ionicons name="chevron-back" size={28} color={textColor} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={toggleSidebar} style={styles.actionButton}>
                <Ionicons name="menu" size={26} color={textColor} />
              </TouchableOpacity>
            )}
            
            {/* Title moved to left section */}
            <Text style={[styles.title, { color: textColor, marginLeft: 10 }]} numberOfLines={1}>
              {title}
            </Text>
          </View>

          {/* Right Side - User Profile or Custom Component */}
          <View style={styles.rightSection}>
            {rightComponent || (
              user ? (
                <TouchableOpacity 
                  style={styles.userProfileSection} 
                  onPress={handleUserProfilePress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.userName}>{getUserName()}</Text>
                  <View style={styles.userAvatar}>
                    <Text style={styles.userEmoji}>{getUserEmoji()}</Text>
                  </View>
                </TouchableOpacity>
              ) : null
            )}
          </View>
        </View>
      </SafeAreaView>

      {/* Sidebar Modal */}
      <Modal
        visible={sidebarVisible}
        transparent={true}
        animationType="none"
        onRequestClose={toggleSidebar}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.overlay} 
            activeOpacity={1} 
            onPress={toggleSidebar}
          />
          
          <Animated.View 
            style={[
              styles.sidebar,
              {
                transform: [{ translateX: slideAnim }],
              },
            ]}
          >
            <SafeAreaView style={styles.sidebarContent}>
              {/* Sidebar Header */}
              <View style={styles.sidebarHeader}>
                <View style={styles.sidebarUserInfo}>
                  <View style={styles.sidebarUserAvatar}>
                    <Text style={styles.sidebarUserEmoji}>{getUserEmoji()}</Text>
                  </View>
                  <View style={styles.sidebarUserDetails}>
                    <Text style={styles.sidebarUserName}>{getUserName()}</Text>
                    <Text style={styles.sidebarUserEmail}>{user?.email}</Text>
                    <View style={styles.subscriptionBadge}>
                      <Text style={styles.subscriptionText}>
                        {user?.subscription?.plan?.toUpperCase() || 'FREE'}
                      </Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity onPress={toggleSidebar} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {/* Menu Items */}
              <View style={styles.menuSection}>
                {menuItems.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.menuItem}
                    onPress={() => handleMenuItemPress(item.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.menuIcon, { backgroundColor: item.color + '20' }]}>
                      <Ionicons name={item.icon} size={24} color={item.color} />
                    </View>
                    <Text style={styles.menuText}>{item.title}</Text>
                    <Ionicons name="chevron-forward" size={20} color="#999" />
                  </TouchableOpacity>
                ))}
              </View>

              {/* Logout Section */}
              <View style={styles.logoutSection}>
                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={() => handleMenuItemPress('logout')}
                  activeOpacity={0.7}
                >
                  <View style={[styles.menuIcon, { backgroundColor: '#FF6B6B20' }]}>
                    <Ionicons name="log-out" size={24} color="#FF6B6B" />
                  </View>
                  <Text style={[styles.menuText, { color: '#FF6B6B' }]}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#FFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 60,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
  },
  title: {
    fontSize: 20,
    fontFamily: 'Nunito_700Bold',
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  userProfileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderRadius: 20,
  },
  userName: {
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    color: '#4A4A4A',
    marginRight: 8,
    maxWidth: 80,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F0F0FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#6A5ACD',
  },
  userEmoji: {
    fontSize: 16,
  },
  
  // Sidebar Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: height,
    width: width * 0.85,
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  sidebarContent: {
    flex: 1,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 24,
    backgroundColor: '#F8F9FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E6E6FA',
  },
  sidebarUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sidebarUserAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6A5ACD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sidebarUserEmoji: {
    fontSize: 24,
  },
  sidebarUserDetails: {
    flex: 1,
  },
  sidebarUserName: {
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
    color: '#4A4A4A',
    marginBottom: 4,
  },
  sidebarUserEmail: {
    fontSize: 14,
    fontFamily: 'Nunito_400Regular',
    color: '#666',
    marginBottom: 8,
  },
  subscriptionBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#6A5ACD',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  subscriptionText: {
    fontSize: 10,
    fontFamily: 'Nunito_600SemiBold',
    color: '#FFF',
  },
  closeButton: {
    padding: 4,
  },
  menuSection: {
    flex: 1,
    paddingTop: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Nunito_600SemiBold',
    color: '#4A4A4A',
  },
  logoutSection: {
    borderTopWidth: 1,
    borderTopColor: '#E6E6FA',
    padding: 24,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});