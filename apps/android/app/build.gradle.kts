plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "app.diamotion.com"
    compileSdk = 36
    defaultConfig {
        applicationId = "app.diamotion.com"
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "0.0"
    }
    // One debug key for every build, so a new APK installs over the old one and keeps the project.
    // It only signs test builds: a release needs its own key, kept out of the repository.
    signingConfigs { getByName("debug") { storeFile = file("debug.keystore") } }
    buildFeatures { compose = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}

dependencies {
    implementation(project(":engine"))
    implementation(platform("androidx.compose:compose-bom:2025.10.01"))
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.activity:activity-compose:1.11.0")
    implementation("androidx.core:core:1.16.0")
    val media3 = "1.11.2"
    for (m in listOf("common", "effect", "transformer", "ui")) implementation("androidx.media3:media3-$m:$media3")
}
