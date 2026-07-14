package com.example.clientmod.config;

/** Plain data holder serialized to config/clientmod.json via Gson. */
public class ClientConfig {
    // HUD tab
    public boolean hudEnabled = true;
    public boolean showFps = true;
    public boolean showCoords = true;
    public boolean showKeystrokes = true;
    public int hudTextColor = 0xFFFFFF;

    // Menu tab
    public boolean customMainMenuEnabled = true;

    // General tab (reserved for future options)
}
