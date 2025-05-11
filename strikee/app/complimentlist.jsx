import React, { useState, useEffect } from "react";
import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  FlatList,
  Image,
} from "react-native";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import Icon from "react-native-vector-icons/Ionicons";
import { getAuth } from "firebase/auth";
import { getFirestore, collection, query, where, getDocs } from "firebase/firestore";

const Compliment = () => {
  const router = useRouter();
  const { width, height } = Dimensions.get("screen");
  const auth = getAuth();
  const db = getFirestore();
  const [compliments, setCompliments] = useState([]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        const currentUserID = user.uid;
        console.log("User authenticated:", currentUserID);

        const fetchCompliments = async () => {
          try {
            const q = query(collection(db, "compliments"), where("receiverId", "==", currentUserID));
            const querySnapshot = await getDocs(q);

            console.log("Query Snapshot Size:", querySnapshot.size);
            querySnapshot.forEach((doc) => {
              console.log("Compliment Data:", doc.id, doc.data());
            });

            if (querySnapshot.empty) {
              console.log("No compliments found for this user.");
            }

            const fetchedCompliments = querySnapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }));

            setCompliments(fetchedCompliments);
          } catch (error) {
            console.error("Error fetching compliments:", error);
          }
        };

        fetchCompliments();
      } else {
        console.log("No authenticated user.");
      }
    });

    return unsubscribe; 
  }, []);

  const [fontsLoaded] = useFonts({
    CustomFont: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
  });

  if (!fontsLoaded) {
    return null;
  }

  const renderItem = ({ item }) => (
    <View style={styles.complimentContainer}>
      {item.image && <Image source={{ uri: item.image }} style={styles.image} />}
      <Text style={styles.senderName}>{item.anonymous ? "Anonymous" : item.senderName}</Text>
      <Text style={styles.complimentText}>{item.text}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Icon name="arrow-back" size={width * 0.065} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Compliments</Text>
      </View>
      <FlatList
        data={compliments}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.emptyText}>No compliments yet.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
    paddingHorizontal: Dimensions.get("screen").width * 0.05,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Dimensions.get("screen").height * 0.03,
    marginBottom: Dimensions.get("screen").height * 0.02,
  },
  title: {
    color: "white",
    fontFamily:'CustomFont',
    fontSize: Dimensions.get("screen").width * 0.079,
    marginLeft: Dimensions.get("screen").width * 0.04,
  },
  complimentContainer: {
    backgroundColor: "#1a1a1a",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  senderName: {
    color: "pink",
    fontSize: 16,
    fontFamily :'CustomFont'
  },
  complimentText: {
    color: "white",
    fontSize: 14,
    marginTop: 5,
    fontFamily :'CustomFont'
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: 10,
    marginBottom: 10,
  },
  emptyText: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    marginTop: 20,
  },
});

export default Compliment;