plugins { id("com.android.application") }

android {
    namespace = "app.reffect.com"
    compileSdk = 36
    defaultConfig {
        applicationId = "app.reffect.com"
        minSdk = 23
        targetSdk = 36
        versionCode = 1
        versionName = "0.0"
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}

dependencies {
    val media3 = "1.11.2"
    for (m in listOf("common", "effect", "transformer", "ui")) implementation("androidx.media3:media3-$m:$media3")
}
