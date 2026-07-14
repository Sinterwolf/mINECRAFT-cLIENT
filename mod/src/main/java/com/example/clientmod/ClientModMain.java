package com.example.clientmod;

import com.example.clientmod.config.ConfigManager;
import net.fabricmc.api.ModInitializer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class ClientModMain implements ModInitializer {
    public static final String MOD_ID = "clientmod";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitialize() {
        ConfigManager.load();
        LOGGER.info("[{}] initialized", MOD_ID);
    }
}
