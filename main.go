package main

import (
	"embed"
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"

	"to-do/database"
	"to-do/todo"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	// Wire the layers: db -> repository -> service -> app (controller)
	db, err := database.New("todo.db")
	if err != nil {
		log.Fatal("Error: failed to open database:", err)
	}
	repo := todo.NewTodoRepository(db)
	service := todo.NewTodoService(repo)

	// Create an instance of the app structure
	app := NewApp(service)

	// Create application with options
	err = wails.Run(&options.App{
		Title:  "to-do",
		Width:  1024,
		Height: 768,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 250, G: 249, B: 247, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
