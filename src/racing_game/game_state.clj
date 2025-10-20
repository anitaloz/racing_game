(ns racing-game.game-state)

(def game-state (atom {
                       :players {}
                       :connections {}
                       :race-state :lobby
                       :track {:width 800 :height 600 :checkpoints []}
                       :start-time nil
                       }))