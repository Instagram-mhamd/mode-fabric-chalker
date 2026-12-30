package com.shulkerguard;

import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import com.shulkerguard.hud.HeldShulkerHud;
import com.shulkerguard.tooltip.ShulkerClientTooltipComponent;
import com.shulkerguard.tooltip.ShulkerTooltipData;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.item.v1.ItemTooltipCallback;
import net.fabricmc.fabric.api.client.rendering.v1.ClientTooltipComponentCallback;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class ShulkerGuardClient implements ClientModInitializer {
    public static final String MOD_ID = "shulkerguard";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    @Override
    public void onInitializeClient() {
        ShulkerGuardConfig.load();

        // Register custom 9x3 grid renderer inside item tooltips
        ClientTooltipComponentCallback.EVENT.register(data -> {
            if (data instanceof ShulkerTooltipData shulkerData) {
                return new ShulkerClientTooltipComponent(shulkerData);
            }
            return null;
        });

        // Add scam alerts and real content counts to every shulker tooltip (AH + inventories)
        ItemTooltipCallback.EVENT.register((stack, context, type, lines) -> {
            if (!ShulkerInspection.isShulkerBox(stack)) {
                return;
            }

            ShulkerGuardConfig config = ShulkerGuardConfig.get();
            ShulkerInspection.InspectionResult result = ShulkerInspection.inspect(stack);

            if (config.hideVanillaSummaryLines && config.enableTooltipGrid) {
                lines.removeIf(line -> {
                    if (line.getContents() instanceof TranslatableContents tc) {
                        String key = tc.getKey();
                        return key.startsWith("container.shulkerBox.")
                                || key.equals("item.container.item_count")
                                || key.equals("item.container.more_items");
                    }
                    return false;
                });
            }

            boolean ar = config.useArabicAlerts;

            if (!result.hasContainerComponent()) {
                if (config.showEmptyNotice) {
                    String msg = ar
                            ? "السيرفر لم يُرسل بيانات محتوى هذا الشالكر"
                            : "Server did not send container contents";
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.DARK_GRAY));
                }
                return;
            }

            if (config.enableScamAlerts && result.isSuspicious()) {
                switch (result.scamStatus()) {
                    case JUNK_ONLY -> {
                        String msg = ar
                                ? "⚠ تحذير احتيال! الشالكر يحتوي على خردة فقط: " + result.summaryText()
                                : "⚠ SCAM WARNING! Contains junk only: " + result.summaryText();
                        lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                    }
                    case EMPTY -> {
                        String msg = ar
                                ? "⚠ تنبيه احتيال! الاسم مغري لكن الشالكر فارغ تماماً!"
                                : "⚠ WARNING! Label claims value but shulker is EMPTY!";
                        lines.add(Component.literal(msg).withStyle(ChatFormatting.RED, ChatFormatting.BOLD));
                    }
                    case LOW_VALUE_MISMATCH -> {
                        String msg = ar
                                ? "⚠ مشبوه! بالداخل " + result.totalItemCount() + " عنصر فقط: " + result.summaryText()
                                : "⚠ SUSPICIOUS! Only " + result.totalItemCount() + " item(s): " + result.summaryText();
                        lines.add(Component.literal(msg).withStyle(ChatFormatting.GOLD, ChatFormatting.BOLD));
                    }
                    default -> {
                    }
                }
            }

            if (result.filledSlots() == 0) {
                if (config.showEmptyNotice && !result.isSuspicious()) {
                    String msg = ar ? "شالكر فارغ (0/27)" : "Empty shulker box (0/27)";
                    lines.add(Component.literal(msg).withStyle(ChatFormatting.GRAY));
                }
            } else {
                String msg = ar
                        ? "المحتوى الفعلي: " + result.filledSlots() + "/27 خانة"
                        + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText())
                        : "Contents: " + result.filledSlots() + "/27 slots"
                        + (result.summaryText().isEmpty() ? "" : " · " + result.summaryText());
                lines.add(Component.literal(msg).withStyle(ChatFormatting.AQUA));
            }
        });

        // Register held-shulker HUD for live preview outside Auction House without opening
        HeldShulkerHud.register();

        LOGGER.info("Shulker Guard initialized for Minecraft 26.2");
    }
}
