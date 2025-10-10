const { ethers } = require("hardhat");

async function main() {
    console.log("Deploying EventCertificateCollection...");
    
    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying with account:", deployer.address);
    
    // Get the contract factory
    const EventCertificateCollection = await ethers.getContractFactory("EventCertificateCollection");
    
    // Deploy the contract with initial owner
    const collection = await EventCertificateCollection.deploy(deployer.address);
    
    // Wait for deployment to complete
    await collection.deployed();
    
    console.log("✅ EventCertificateCollection deployed to:", collection.address);
    console.log("🔗 Transaction hash:", collection.deployTransaction.hash);
    
    // Verify deployment
    const name = await collection.name();
    const symbol = await collection.symbol();
    const totalSupply = await collection.totalSupply();
    
    console.log("\n📋 Contract Details:");
    console.log("Name:", name);
    console.log("Symbol:", symbol);
    console.log("Total Supply:", totalSupply.toString());
    console.log("Owner:", await collection.owner());
    
    console.log("\n🎯 Contract deployed successfully!");
    console.log("Copy this address to your .env file as NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS");
    console.log("Address:", collection.address);
    
    return collection.address;
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });